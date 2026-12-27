"""Strict Pydantic DTO schemas for FastAPI endpoints."""

from __future__ import annotations

from typing import Dict, Optional
from pydantic import BaseModel, Field


class SimulationRequest(BaseModel):
    target_date: Optional[str] = None
    rainfall_mm: float = Field(default=15.0, ge=0.0, le=120.0)
    temperature_c: float = Field(default=27.5, ge=15.0, le=42.0)
    is_holiday: bool = False
    promo_active: bool = False
    horizon_days: int = Field(default=7, ge=1, le=30)


class StockOpnameRequest(BaseModel):
    stocks: Dict[str, float]
    recorded_by: str = Field(default="Staf Dapur Closing", min_length=2, max_length=100)
    audit_date: Optional[str] = None
    entry_modes: Optional[Dict[str, str]] = None


class BOMUpdateRequest(BaseModel):
    quantity_per_portion: float = Field(gt=0.0, le=10000.0)


class IngredientUpsertRequest(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    unit: str = Field(min_length=1, max_length=20)
    cost_per_unit: float = Field(ge=0.0)
    safety_stock: float = Field(ge=0.0)
    current_stock: float = Field(ge=0.0)
    shelf_life_days: int = Field(default=7, ge=1, le=365)
    category: str = Field(default="perishable", max_length=64)


class SandboxProfileRequest(BaseModel):
    profile_id: str
    n_days: int = Field(default=365, ge=90, le=730)
    seed: int = Field(default=42, ge=1, le=99999)


class SalesSimulationRequest(BaseModel):
    sales: Dict[str, int]
    sale_date: Optional[str] = None
    rainfall_mm: float = Field(default=10.0, ge=0.0, le=120.0)
    temperature_c: float = Field(default=28.0, ge=15.0, le=42.0)
    is_holiday: bool = False
    promo_active: bool = False
    deduct_stock: bool = True
    horizon_days: int = Field(default=7, ge=1, le=30)
