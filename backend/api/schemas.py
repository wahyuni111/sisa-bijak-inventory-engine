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


class StockOpnameRequest(BaseModel):
    stocks: Dict[str, float]
    recorded_by: str = Field(default="Staf Dapur Closing", min_length=2, max_length=100)
    audit_date: Optional[str] = None
    entry_modes: Optional[Dict[str, str]] = None


class BOMUpdateRequest(BaseModel):
    quantity_per_portion: float = Field(gt=0.0, le=100.0)


class SandboxProfileRequest(BaseModel):
    profile_id: str
    n_days: int = Field(default=365, ge=90, le=730)
    seed: int = Field(default=42, ge=1, le=99999)
