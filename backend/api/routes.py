"""REST API Routes for SISA-BIJAK."""

from __future__ import annotations

import io
from typing import Any, Dict

import pandas as pd
from fastapi import APIRouter, File, HTTPException, UploadFile

from backend.api.schemas import (
    BOMUpdateRequest,
    IngredientUpsertRequest,
    SalesSimulationRequest,
    SandboxProfileRequest,
    SimulationRequest,
    StockOpnameRequest,
)
from backend.application.use_cases import SisaBijakUseCases
from backend.core.config import settings
from backend.infrastructure.db.session import db_manager
from backend.infrastructure.ml.ml_bridge import ml_bridge

router = APIRouter(prefix="/api", tags=["SISA-BIJAK API"])


@router.get("/health")
def health_check() -> Dict[str, Any]:
    ml_bridge.ensure_loaded()
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "database_backend": db_manager.active_backend,
        "database_note": db_manager.mysql_note or "SQLite active",
        "ml_models_loaded": ml_bridge.forecaster is not None and ml_bridge.classifier is not None,
        "active_profile": ml_bridge.metrics.get("profile_id", settings.default_profile_id),
    }


@router.get("/dashboard")
def get_dashboard(
    target_date: str | None = None,
    rainfall_mm: float = 15.0,
    temperature_c: float = 27.5,
    is_holiday: bool = False,
    promo_active: bool = False,
    horizon_days: int = 7,
) -> Dict[str, Any]:
    with db_manager.session_scope() as session:
        uc = SisaBijakUseCases(session, ml_bridge)
        uc.ensure_seeded(settings.default_profile_id)
        return uc.get_dashboard_state(
            target_date=target_date,
            rainfall_mm=rainfall_mm,
            temperature_c=temperature_c,
            is_holiday=is_holiday,
            promo_active=promo_active,
            horizon_days=horizon_days,
        )


@router.post("/forecast/simulate")
def simulate_forecast(payload: SimulationRequest) -> Dict[str, Any]:
    with db_manager.session_scope() as session:
        uc = SisaBijakUseCases(session, ml_bridge)
        uc.ensure_seeded(settings.default_profile_id)
        return uc.get_dashboard_state(
            target_date=payload.target_date,
            rainfall_mm=payload.rainfall_mm,
            temperature_c=payload.temperature_c,
            is_holiday=payload.is_holiday,
            promo_active=payload.promo_active,
            horizon_days=payload.horizon_days,
        )


@router.post("/opname/submit")
def submit_opname(payload: StockOpnameRequest) -> Dict[str, Any]:
    with db_manager.session_scope() as session:
        uc = SisaBijakUseCases(session, ml_bridge)
        uc.ensure_seeded(settings.default_profile_id)
        return uc.submit_stock_opname(
            stocks=payload.stocks,
            recorded_by=payload.recorded_by,
            audit_date=payload.audit_date,
            entry_modes=payload.entry_modes,
        )


@router.get("/sales/history")
def get_sales_history(days: int = 30) -> Dict[str, Any]:
    with db_manager.session_scope() as session:
        uc = SisaBijakUseCases(session, ml_bridge)
        uc.ensure_seeded(settings.default_profile_id)
        return uc.get_editable_sales_history(days=days)


@router.post("/sales/simulate-submit")
def submit_sales_simulation(payload: SalesSimulationRequest) -> Dict[str, Any]:
    try:
        with db_manager.session_scope() as session:
            uc = SisaBijakUseCases(session, ml_bridge)
            uc.ensure_seeded(settings.default_profile_id)
            return uc.submit_sales_simulation(
                sales=payload.sales,
                sale_date=payload.sale_date,
                rainfall_mm=payload.rainfall_mm,
                temperature_c=payload.temperature_c,
                is_holiday=payload.is_holiday,
                promo_active=payload.promo_active,
                deduct_stock=payload.deduct_stock,
                horizon_days=payload.horizon_days,
            )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.put("/bom/{bom_id}")
def update_bom(bom_id: int, payload: BOMUpdateRequest) -> Dict[str, Any]:
    with db_manager.session_scope() as session:
        uc = SisaBijakUseCases(session, ml_bridge)
        return uc.update_bom(bom_id=bom_id, new_quantity=payload.quantity_per_portion)


@router.post("/ingredients")
def add_ingredient(payload: IngredientUpsertRequest) -> Dict[str, Any]:
    with db_manager.session_scope() as session:
        uc = SisaBijakUseCases(session, ml_bridge)
        return uc.add_ingredient(
            name=payload.name,
            unit=payload.unit,
            cost_per_unit=payload.cost_per_unit,
            safety_stock=payload.safety_stock,
            current_stock=payload.current_stock,
            shelf_life_days=payload.shelf_life_days,
            category=payload.category,
        )


@router.put("/ingredients/{ingredient_id}")
def update_ingredient(ingredient_id: str, payload: IngredientUpsertRequest) -> Dict[str, Any]:
    try:
        with db_manager.session_scope() as session:
            uc = SisaBijakUseCases(session, ml_bridge)
            return uc.update_ingredient(
                ingredient_id=ingredient_id,
                name=payload.name,
                unit=payload.unit,
                cost_per_unit=payload.cost_per_unit,
                safety_stock=payload.safety_stock,
                current_stock=payload.current_stock,
                shelf_life_days=payload.shelf_life_days,
                category=payload.category,
            )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/ml-lab/metrics")
def get_ml_metrics() -> Dict[str, Any]:
    ml_bridge.ensure_loaded()
    return ml_bridge.metrics


@router.get("/sandbox/profiles")
def list_sandbox_profiles() -> Dict[str, Any]:
    return {"profiles": ml_bridge.list_available_profiles()}


@router.post("/sandbox/profile")
def switch_sandbox_profile(payload: SandboxProfileRequest) -> Dict[str, Any]:
    try:
        with db_manager.session_scope() as session:
            uc = SisaBijakUseCases(session, ml_bridge)
            return uc.switch_sandbox_profile(
                profile_id=payload.profile_id,
                n_days=payload.n_days,
                seed=payload.seed,
            )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/sandbox/upload-sales")
async def upload_sales_csv(file: UploadFile = File(...)) -> Dict[str, Any]:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="File harus berformat .csv")
    raw = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(raw))
        with db_manager.session_scope() as session:
            uc = SisaBijakUseCases(session, ml_bridge)
            uc.ensure_seeded(settings.default_profile_id)
            return uc.ingest_custom_sales_csv(df)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Gagal memproses CSV: {exc}") from exc
