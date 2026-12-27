"""
Application Settings supporting XAMPP MySQL and automatic local SQLite fallback.
Configure via `backend/.env` or environment variables without hardcoding secrets.
"""

from __future__ import annotations

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SQLITE_PATH = BACKEND_ROOT / "data" / "sisa_bijak.db"


class Settings(BaseSettings):
    app_name: str = "SISA-BIJAK API"
    app_version: str = "2.0.0"

    # Database backend: "mysql" (XAMPP) or "sqlite" (zero-config local file)
    # If "auto", tries XAMPP MySQL first and falls back to SQLite gracefully.
    db_backend: str = "auto"

    # XAMPP MySQL defaults (override in backend/.env if needed)
    mysql_host: str = "127.0.0.1"
    mysql_port: int = 3306
    mysql_user: str = "root"
    mysql_password: str = ""
    mysql_database: str = "sisa_bijak"

    # Default ML sandbox profile when seeding initially
    default_profile_id: str = "coffee_bar"

    # Comma-separated allowed CORS origins, or "*" for public demo deployments
    cors_origins: str = "*"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def mysql_url(self) -> str:
        pwd = f":{self.mysql_password}" if self.mysql_password else ""
        return (
            f"mysql+pymysql://{self.mysql_user}{pwd}@{self.mysql_host}:{self.mysql_port}"
            f"/{self.mysql_database}?charset=utf8mb4"
        )

    @property
    def mysql_server_url(self) -> str:
        """Server-level URL (without database) to auto-create `sisa_bijak` schema in XAMPP."""
        pwd = f":{self.mysql_password}" if self.mysql_password else ""
        return f"mysql+pymysql://{self.mysql_user}{pwd}@{self.mysql_host}:{self.mysql_port}/?charset=utf8mb4"

    @property
    def sqlite_url(self) -> str:
        DEFAULT_SQLITE_PATH.parent.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{DEFAULT_SQLITE_PATH.as_posix()}"


settings = Settings()
