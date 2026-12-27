"""
Domain Entities for SISA-BIJAK Backend.
Zero framework dependencies (pure Python dataclasses).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, Optional


@dataclass
class StoreEntity:
    id: str
    profile_id: str
    name: str
    location: str


@dataclass
class IngredientEntity:
    id: str
    store_id: str
    name: str
    unit: str
    cost_per_unit: float
    safety_stock: float
    current_stock: float
    shelf_life_days: int
    lead_time_days: int
    category: str


@dataclass
class MenuEntity:
    id: str
    store_id: str
    name: str
    category: str
    price: float
    base_demand: float
    is_active: bool = True


@dataclass
class RecipeBOMEntity:
    id: int
    store_id: str
    menu_id: str
    ingredient_id: str
    quantity_per_portion: float


@dataclass
class MenuForecastEntity:
    menu_id: str
    menu_name: str
    category: str
    predicted_portions: float
    predicted_p90: float
    residual_std: float


@dataclass
class ProcurementRecommendationEntity:
    ingredient_id: str
    ingredient_name: str
    unit: str
    cost_per_unit: float
    shelf_life_days: int
    current_stock: float
    gross_forecast_need: float
    gross_p90_need: float
    dynamic_safety_stock: float
    net_recommendation: float
    days_of_supply: float
    risk_class: str
    risk_confidence: float
    risk_probabilities: Dict[str, float]
    action_status: str  # "BELI" | "HOLD" | "STOP RESTOCK"
    estimated_cost: float
    capital_saved: float
    prescriptive_action: str
    reason: str


@dataclass
class OpnameAuditEntity:
    date: str
    ingredient_id: str
    ingredient_name: str
    unit: str
    opening_stock: float
    restock_qty: float
    theoretical_usage: float
    expected_closing: float
    actual_remaining: float
    variance_qty: float
    variance_pct: float
    shrinkage_loss_rp: float
    audit_status: str  # "NORMAL" | "WARNING_DRIFT" | "ANOMALY_LEAKAGE"
    recorded_by: str
    recorded_at: Optional[str] = None
