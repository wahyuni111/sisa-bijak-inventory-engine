"""FastAPI Application Entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.routes import router
from backend.application.use_cases import SisaBijakUseCases
from backend.core.config import settings
from backend.infrastructure.db.session import db_manager
from backend.infrastructure.ml.ml_bridge import ml_bridge


@asynccontextmanager
async def lifespan(_: FastAPI):
    db_manager.initialize()
    ml_bridge.ensure_loaded()
    with db_manager.session_scope() as session:
        uc = SisaBijakUseCases(session, ml_bridge)
        uc.ensure_seeded(settings.default_profile_id)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="SISA-BIJAK Backend API (Clean Architecture + XGBoost/RandomForest ML + XAMPP MySQL)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
