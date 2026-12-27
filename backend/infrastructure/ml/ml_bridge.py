"""
ML Adapter Bridge connecting Backend Use Cases to `ml_engine` models & pipelines.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any, Dict, List

import numpy as np
import pandas as pd

from backend.domain.entities import MenuEntity, MenuForecastEntity
from ml_engine.data_generator.culinary_simulator import (
    BUSINESS_PROFILES,
    ProfileCatalog,
    generate_synthetic_dataset,
)
from ml_engine.features.feature_engineering import (
    build_single_demand_feature_row,
    build_single_risk_feature_row,
)
from ml_engine.models.demand_forecaster import DemandForecaster
from ml_engine.models.risk_classifier import RiskClassifier
from ml_engine.pipeline import load_artifacts, train_and_save_artifacts


class MLBridge:
    """Singleton-style adapter wrapping trained DemandForecaster and RiskClassifier."""

    def __init__(self) -> None:
        self.forecaster: DemandForecaster | None = None
        self.classifier: RiskClassifier | None = None
        self.metrics: Dict[str, Any] = {}
        self.sales_df: pd.DataFrame | None = None
        self.inventory_df: pd.DataFrame | None = None

    def ensure_loaded(self) -> None:
        if self.forecaster is None or self.classifier is None:
            bundle = load_artifacts()
            self.forecaster = bundle["forecaster"]
            self.classifier = bundle["classifier"]
            self.metrics = bundle["metrics"]
            self.sales_df = bundle["sales_df"]
            self.inventory_df = bundle["inventory_df"]

    def retrain_for_profile(
        self,
        profile_id: str,
        n_days: int = 365,
        seed: int = 42,
    ) -> tuple[Dict[str, Any], pd.DataFrame, pd.DataFrame, ProfileCatalog]:
        sales_df, inventory_df, catalog = generate_synthetic_dataset(
            profile_id=profile_id,
            n_days=n_days,
            seed=seed,
        )
        metrics = train_and_save_artifacts(
            profile_id=profile_id,
            n_days=n_days,
            seed=seed,
            custom_sales_df=sales_df,
            custom_inventory_df=inventory_df,
        )
        bundle = load_artifacts()
        self.forecaster = bundle["forecaster"]
        self.classifier = bundle["classifier"]
        self.metrics = metrics
        self.sales_df = sales_df
        self.inventory_df = inventory_df
        return metrics, sales_df, inventory_df, catalog

    def retrain_from_sales_dataframe(
        self,
        sales_df: pd.DataFrame,
        profile_id: str,
    ) -> Dict[str, Any]:
        metrics = train_and_save_artifacts(
            profile_id=profile_id,
            custom_sales_df=sales_df,
        )
        bundle = load_artifacts()
        self.forecaster = bundle["forecaster"]
        self.classifier = bundle["classifier"]
        self.metrics = metrics
        self.sales_df = sales_df
        return metrics

    def predict_menus_for_date(
        self,
        menus: List[MenuEntity],
        recent_sales_map: Dict[str, List[float]],
        target_date: str,
        rainfall_mm: float,
        temperature_c: float,
        is_holiday: bool,
        promo_active: bool,
        horizon_days: int = 7,
    ) -> List[MenuForecastEntity]:
        self.ensure_loaded()
        assert self.forecaster is not None

        anchor = date.fromisoformat(target_date)
        results: List[MenuForecastEntity] = []

        # Simulate up to 7 sequential autoregressive days (capturing weekday/weekend cycle)
        # and scale cleanly to requested horizon_days (e.g. 3, 7, or 30 days)
        cycle_days = min(max(horizon_days, 1), 7)
        for menu in menus:
            hist = list(recent_sales_map.get(menu.id, [menu.base_demand] * 14))
            day1_p50 = 0.0
            day1_p90 = 0.0
            day1_std = 2.0
            sum_p50 = 0.0
            sum_p90 = 0.0

            for step in range(cycle_days):
                step_iso = (anchor + timedelta(days=step)).isoformat()
                row = build_single_demand_feature_row(
                    menu_id=menu.id,
                    target_date=step_iso,
                    rainfall_mm=rainfall_mm if step == 0 else max(0.0, rainfall_mm * 0.6),
                    temperature_c=temperature_c,
                    is_holiday=is_holiday if step == 0 else False,
                    promo_active=promo_active if step == 0 else False,
                    recent_sales=hist,
                )
                pred = self.forecaster.predict(row, menu.id)
                if step == 0:
                    day1_p50 = pred["predicted_p50"]
                    day1_p90 = pred["predicted_p90"]
                    day1_std = pred["residual_std"]
                sum_p50 += pred["predicted_p50"]
                sum_p90 += pred["predicted_p90"]
                hist.append(pred["predicted_p50"])

            scale_factor = horizon_days / float(cycle_days)
            results.append(
                MenuForecastEntity(
                    menu_id=menu.id,
                    menu_name=menu.name,
                    category=menu.category,
                    predicted_portions=day1_p50,
                    predicted_p90=day1_p90,
                    residual_std=day1_std,
                    predicted_portions_horizon=round(sum_p50 * scale_factor, 1),
                    predicted_p90_horizon=round(sum_p90 * scale_factor, 1),
                )
            )
        return results

    def predict_ingredient_risk(self, features: Dict[str, Any]) -> Dict[str, Any]:
        self.ensure_loaded()
        assert self.classifier is not None

        row = build_single_risk_feature_row(
            days_of_supply=float(features["days_of_supply"]),
            shelf_life_days=int(features["shelf_life_days"]),
            demand_velocity_ratio=float(features["demand_velocity_ratio"]),
            stock_to_safety_ratio=float(features["stock_to_safety_ratio"]),
            cost_per_unit=float(features["cost_per_unit"]),
            menu_dependency_count=int(features["menu_dependency_count"]),
        )
        return self.classifier.predict(row)

    def generate_7day_trend(
        self,
        menus: List[MenuEntity],
        recent_sales_map: Dict[str, List[float]],
        sales_df: pd.DataFrame,
        target_date: str,
        rainfall_mm: float,
        temperature_c: float,
        is_holiday: bool,
        promo_active: bool,
    ) -> List[Dict[str, Any]]:
        """Combine last 4 actual POS days + next 3 autoregressive ML forecast days."""
        self.ensure_loaded()
        assert self.forecaster is not None

        day_labels = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
        points: List[Dict[str, Any]] = []

        if not sales_df.empty:
            daily_totals = (
                sales_df.groupby("date", as_index=False)["portions_sold"]
                .sum()
                .sort_values("date")
                .tail(4)
            )
            for _, r in daily_totals.iterrows():
                dt = date.fromisoformat(str(r["date"]))
                points.append(
                    {
                        "day_name": day_labels[dt.weekday()],
                        "date": dt.isoformat(),
                        "total_portions": int(r["portions_sold"]),
                        "p90_upper": int(r["portions_sold"]),
                        "is_forecast": False,
                    }
                )

        # Autoregressive multi-day forward forecast (3 days)
        working_sales = {k: list(v) for k, v in recent_sales_map.items()}
        anchor = date.fromisoformat(target_date)
        for step in range(3):
            step_dt = anchor + timedelta(days=step)
            step_iso = step_dt.isoformat()
            total_p50 = 0.0
            total_p90 = 0.0
            for menu in menus:
                hist = working_sales.get(menu.id, [menu.base_demand] * 14)
                row = build_single_demand_feature_row(
                    menu_id=menu.id,
                    target_date=step_iso,
                    rainfall_mm=rainfall_mm if step == 0 else max(0.0, rainfall_mm * 0.6),
                    temperature_c=temperature_c,
                    is_holiday=is_holiday if step == 0 else False,
                    promo_active=promo_active if step == 0 else False,
                    recent_sales=hist,
                )
                pred = self.forecaster.predict(row, menu.id)
                total_p50 += pred["predicted_p50"]
                total_p90 += pred["predicted_p90"]
                hist.append(pred["predicted_p50"])
                working_sales[menu.id] = hist

            points.append(
                {
                    "day_name": day_labels[step_dt.weekday()],
                    "date": step_iso,
                    "total_portions": int(round(total_p50)),
                    "p90_upper": int(round(total_p90)),
                    "is_forecast": True,
                }
            )

        return points

    @staticmethod
    def list_available_profiles() -> List[Dict[str, str]]:
        return [
            {
                "profile_id": p.profile_id,
                "store_name": p.store_name,
                "location": p.location,
                "menus_count": str(len(p.menus)),
                "ingredients_count": str(len(p.ingredients)),
            }
            for p in BUSINESS_PROFILES.values()
        ]


ml_bridge = MLBridge()
