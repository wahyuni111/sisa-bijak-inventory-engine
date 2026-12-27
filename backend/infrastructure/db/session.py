"""
Database Connection Manager supporting XAMPP MySQL + automatic SQLite fallback.
"""

from __future__ import annotations

from contextlib import contextmanager
from typing import Generator, Optional

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from backend.core.config import settings
from backend.infrastructure.db.models import Base


class DatabaseManager:
    """Manages SQLAlchemy engine & session lifecycle for MySQL (XAMPP) or SQLite."""

    def __init__(self) -> None:
        self.engine: Optional[Engine] = None
        self.SessionLocal: Optional[sessionmaker] = None
        self.active_backend: str = "uninitialized"
        self.mysql_note: str = ""

    def initialize(self) -> None:
        mode = settings.db_backend.lower().strip()

        if mode in ("mysql", "auto"):
            try:
                # 1. Auto-create database in XAMPP MySQL if not yet imported
                server_engine = create_engine(
                    settings.mysql_server_url,
                    pool_pre_ping=True,
                    connect_args={"connect_timeout": 2},
                )
                with server_engine.connect() as conn:
                    conn.execute(
                        text(
                            f"CREATE DATABASE IF NOT EXISTS `{settings.mysql_database}` "
                            "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
                        )
                    )
                    conn.commit()
                server_engine.dispose()

                # 2. Connect to target MySQL database
                mysql_engine = create_engine(
                    settings.mysql_url,
                    pool_pre_ping=True,
                    pool_recycle=3600,
                    connect_args={"connect_timeout": 3},
                )
                with mysql_engine.connect() as conn:
                    conn.execute(text("SELECT 1"))

                self.engine = mysql_engine
                self.active_backend = "mysql (XAMPP)"
                self.mysql_note = (
                    f"Connected to XAMPP MySQL {settings.mysql_host}:{settings.mysql_port}/{settings.mysql_database}"
                )
            except Exception as exc:
                self.mysql_note = f"XAMPP MySQL unreachable ({exc.__class__.__name__})"
                if mode == "mysql":
                    raise RuntimeError(
                        f"DB_BACKEND=mysql requested but XAMPP MySQL connection failed: {exc}"
                    ) from exc

        if self.engine is None:
            self.engine = create_engine(
                settings.sqlite_url,
                connect_args={"check_same_thread": False},
            )
            self.active_backend = "sqlite (Local Fallback)"

        Base.metadata.create_all(bind=self.engine)
        self.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)

    @contextmanager
    def session_scope(self) -> Generator[Session, None, None]:
        if self.SessionLocal is None:
            self.initialize()
        assert self.SessionLocal is not None
        session = self.SessionLocal()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()


db_manager = DatabaseManager()
