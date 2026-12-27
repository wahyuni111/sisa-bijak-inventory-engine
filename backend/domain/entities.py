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
    predicted_portions_horizon: float = 0.0
    predicted_p90_horizon: float = 0.0


@dataclass
class OverstockSalvagePlanEntity:
    excess_qty: float
    potential_spoilage_loss_rp: float
    target_menu_id: str
    target_menu_name: str
    bom_qty_per_portion: float
    extra_portions_needed: int
    clearance_window_days: int
    extra_portions_per_day: float
    daily_lift_pct_needed: float
    menu_price: float
    estimated_menu_cogs: float
    recommended_discount_pct: int
    promo_price: float
    expected_waste_reduction_pct: float
    net_financial_benefit_rp: float
    strategy_summary: str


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
    gross_horizon_need: float
    net_recommendation_horizon: float
    estimated_cost_horizon: float
    horizon_days: int
    days_of_supply: float
    risk_class: str
    risk_label: str
    risk_confidence: float
    risk_probabilities: Dict[str, float]
    action_status: str  # "BELI" | "HOLD" | "STOP RESTOCK"
    estimated_cost: float
    capital_saved: float
    prescriptive_action: str
    reason: str
    salvage_plan: Optional[OverstockSalvagePlanEntity] = None


@dataclass
class OpnameSuggestionEntity:
    ingredient_id: str
    ingredient_name: str
    unit: str
    category: str
    shelf_life_days: int
    perishability_tier: str  # "FAST_PERISHABLE" | "SEMI_PERISHABLE" | "DRY_STABLE"
    weighing_priority: str  # "WAJIB_HARIAN" | "AUTO_POS_MINGGUAN"
    previous_recorded_stock: float
    latest_pos_theoretical_usage: float
    inferred_restock: float
    pos_estimated_remaining: float
    entry_mode_default: str  # "MANUAL_WEIGHING" | "AUTO_POS"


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
    entry_mode: str = "MANUAL_WEIGHING"
    recorded_at: Optional[str] = None
