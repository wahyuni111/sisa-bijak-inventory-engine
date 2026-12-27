"""
Application Use Cases orchestrating Domain Services, Repositories, and ML Bridge.
"""

from __future__ import annotations

from dataclasses import asdict
from datetime import date, timedelta
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from backend.domain.services import ReverseBOMDomainService
from backend.infrastructure.db.sqlalchemy_repository import (
    SQLAlchemyInventoryRepository,
    SQLAlchemyOpnameAuditRepository,
    SQLAlchemySalesHistoryRepository,
    SQLAlchemyStoreRepository,
    seed_database_from_profile,
)
from backend.infrastructure.ml.ml_bridge import MLBridge


class SisaBijakUseCases:
    """Application facade executing core product workflows."""

    def __init__(self, session: Session, ml: MLBridge) -> None:
        self.session = session
        self.ml = ml
        self.stores = SQLAlchemyStoreRepository(session)
        self.inventory = SQLAlchemyInventoryRepository(session)
        self.sales = SQLAlchemySalesHistoryRepository(session)
        self.audits = SQLAlchemyOpnameAuditRepository(session)

    def ensure_seeded(self, default_profile_id: str = "coffee_bar") -> None:
        store = self.stores.get_active_store()
        if store is not None:
            return
        self.ml.ensure_loaded()
        if (
            self.ml.metrics.get("profile_id") == default_profile_id
            and self.ml.sales_df is not None
            and self.ml.inventory_df is not None
        ):
            from ml_engine.data_generator.culinary_simulator import BUSINESS_PROFILES

            catalog = BUSINESS_PROFILES[default_profile_id]
            seed_database_from_profile(self.session, catalog, self.ml.sales_df, self.ml.inventory_df)
            return

        _, sales_df, inv_df, catalog = self.ml.retrain_for_profile(profile_id=default_profile_id)
        seed_database_from_profile(self.session, catalog, sales_df, inv_df)

    def get_dashboard_state(
        self,
        target_date: str | None = None,
        rainfall_mm: float = 15.0,
        temperature_c: float = 27.5,
        is_holiday: bool = False,
        promo_active: bool = False,
        horizon_days: int = 7,
    ) -> Dict[str, Any]:
        store = self.stores.get_active_store()
        if store is None:
            raise RuntimeError("No active store found in database.")

        safe_horizon = horizon_days if horizon_days in (1, 3, 7, 30) else 7
        plan_date = target_date or (date.today() + timedelta(days=1)).isoformat()
        ingredients = self.inventory.get_ingredients(store.id)
        menus = self.inventory.get_menus(store.id)
        boms = self.inventory.get_boms(store.id)
        recent_sales_map = self.sales.get_recent_sales_map(store.id, lookback_days=60)
        sales_df = self.sales.get_sales_dataframe(store.id)
        latest_audits = self.audits.get_latest_opnames(store.id, limit=24)
        opnames_history = self.audits.get_opnames_by_days(store.id, days=safe_horizon)

        forecasts = self.ml.predict_menus_for_date(
            menus=menus,
            recent_sales_map=recent_sales_map,
            target_date=plan_date,
            rainfall_mm=rainfall_mm,
            temperature_c=temperature_c,
            is_holiday=is_holiday,
            promo_active=promo_active,
            horizon_days=safe_horizon,
        )

        hist_3d_avg = {
            m.id: float(np.mean(recent_sales_map.get(m.id, [m.base_demand])[-3:])) for m in menus
        }

        plans = ReverseBOMDomainService.calculate_procurement_plans(
            ingredients=ingredients,
            boms=boms,
            forecasts=forecasts,
            historical_3d_forecasts=hist_3d_avg,
            risk_predictor=self.ml.predict_ingredient_risk,
            menus=menus,
            horizon_days=safe_horizon,
        )

        latest_sales = self.sales.get_latest_daily_menu_sales(store.id)
        opname_suggestions = ReverseBOMDomainService.build_opname_suggestions(
            ingredients=ingredients,
            boms=boms,
            latest_menu_sales=latest_sales,
        )

        self.audits.save_procurement_plans(store.id, plan_date, plans)

        trend_7d = self.ml.generate_7day_trend(
            menus=menus,
            recent_sales_map=recent_sales_map,
            sales_df=sales_df,
            target_date=plan_date,
            rainfall_mm=rainfall_mm,
            temperature_c=temperature_c,
            is_holiday=is_holiday,
            promo_active=promo_active,
        )

        trends = ReverseBOMDomainService.compute_business_trends(
            sales_df=sales_df,
            opnames_history=opnames_history,
            menus=menus,
            ingredients=ingredients,
            boms=boms,
            forecasts=forecasts,
            plans=plans,
            horizon_days=safe_horizon,
        )

        kpis = ReverseBOMDomainService.compute_executive_kpis(
            plans=plans,
            forecasts=forecasts,
            menus=menus,
            latest_audits=latest_audits,
            horizon_days=safe_horizon,
        )

        return {
            "store": asdict(store),
            "simulation": {
                "target_date": plan_date,
                "rainfall_mm": rainfall_mm,
                "temperature_c": temperature_c,
                "is_holiday": is_holiday,
                "promo_active": promo_active,
                "horizon_days": safe_horizon,
            },
            "kpis": kpis,
            "menu_forecasts": [asdict(f) for f in forecasts],
            "trend_7d": trend_7d,
            "trends": trends,
            "procurement_plans": [asdict(p) for p in plans],
            "opname_suggestions": [asdict(s) for s in opname_suggestions],
            "ingredients": [asdict(i) for i in ingredients],
            "menus": [asdict(m) for m in menus],
            "boms": [asdict(b) for b in boms],
            "recent_audits": [asdict(a) for a in latest_audits[:12]],
        }

    def submit_stock_opname(
        self,
        stocks: Dict[str, float],
        recorded_by: str = "Staf Dapur Closing",
        audit_date: str | None = None,
        entry_modes: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        store = self.stores.get_active_store()
        if store is None:
            raise RuntimeError("No active store found.")

        target_audit_date = audit_date or date.today().isoformat()
        ingredients = self.inventory.get_ingredients(store.id)
        boms = self.inventory.get_boms(store.id)
        latest_sales = self.sales.get_latest_daily_menu_sales(store.id)

        audits = ReverseBOMDomainService.audit_stock_opname(
            audit_date=target_audit_date,
            ingredients=ingredients,
            boms=boms,
            latest_menu_sales=latest_sales,
            submitted_stocks=stocks,
            recorded_by=recorded_by,
            entry_modes=entry_modes,
        )

        for ing_id, qty in stocks.items():
            self.inventory.update_ingredient_stock(ing_id, qty)

        self.audits.save_opname_audits(store.id, audits)
        self.session.flush()

        dashboard = self.get_dashboard_state()
        return {
            "submitted_audits": [asdict(a) for a in audits],
            "dashboard": dashboard,
        }

    def update_bom(self, bom_id: int, new_quantity: float) -> Dict[str, Any]:
        self.inventory.update_bom_quantity(bom_id, new_quantity)
        self.session.flush()
        return self.get_dashboard_state()

    def update_ingredient(
        self,
        ingredient_id: str,
        name: str,
        unit: str,
        cost_per_unit: float,
        safety_stock: float,
        current_stock: float,
        shelf_life_days: int,
        category: str,
    ) -> Dict[str, Any]:
        self.inventory.update_ingredient(
            ingredient_id=ingredient_id,
            name=name,
            unit=unit,
            cost_per_unit=cost_per_unit,
            safety_stock=safety_stock,
            current_stock=current_stock,
            shelf_life_days=shelf_life_days,
            category=category,
            convert_compatible_unit=True,
        )
        self.session.flush()
        return self.get_dashboard_state()

    def add_ingredient(
        self,
        name: str,
        unit: str,
        cost_per_unit: float,
        safety_stock: float,
        current_stock: float,
        shelf_life_days: int,
        category: str,
    ) -> Dict[str, Any]:
        store = self.stores.get_active_store()
        if store is None:
            raise RuntimeError("No active store found.")
        self.inventory.add_ingredient(
            store_id=store.id,
            name=name,
            unit=unit,
            cost_per_unit=cost_per_unit,
            safety_stock=safety_stock,
            current_stock=current_stock,
            shelf_life_days=shelf_life_days,
            category=category,
        )
        self.session.flush()
        return self.get_dashboard_state()

    def switch_sandbox_profile(self, profile_id: str, n_days: int = 365, seed: int = 42) -> Dict[str, Any]:
        metrics, sales_df, inv_df, catalog = self.ml.retrain_for_profile(
            profile_id=profile_id,
            n_days=n_days,
            seed=seed,
        )
        seed_database_from_profile(self.session, catalog, sales_df, inv_df)
        self.session.flush()
        dashboard = self.get_dashboard_state()
        return {
            "metrics": metrics,
            "dashboard": dashboard,
        }

    def ingest_custom_sales_csv(self, df: pd.DataFrame) -> Dict[str, Any]:
        store = self.stores.get_active_store()
        if store is None:
            raise RuntimeError("No active store found.")

        required_cols = {"date", "menu_id", "portions_sold"}
        missing = required_cols - set(df.columns)
        if missing:
            raise ValueError(f"CSV missing required columns: {sorted(missing)}")

        work_df = df.copy()
        work_df["date_dt"] = pd.to_datetime(work_df["date"])
        work_df["date"] = work_df["date_dt"].dt.strftime("%Y-%m-%d")
        work_df["day_of_week"] = work_df["date_dt"].dt.weekday
        work_df["day_of_month"] = work_df["date_dt"].dt.day
        work_df["month"] = work_df["date_dt"].dt.month
        work_df["is_weekend"] = (work_df["day_of_week"] >= 5).astype(int)

        if "menu_name" not in work_df.columns:
            work_df["menu_name"] = work_df["menu_id"].astype(str)
        if "menu_category" not in work_df.columns:
            work_df["menu_category"] = "Custom CSV"
        if "price" not in work_df.columns:
            work_df["price"] = 18000.0
        if "is_holiday" not in work_df.columns:
            work_df["is_holiday"] = 0
        if "is_payday" not in work_df.columns:
            work_df["is_payday"] = ((work_df["day_of_month"] >= 25) | (work_df["day_of_month"] <= 4)).astype(int)
        if "rainfall_mm" not in work_df.columns:
            work_df["rainfall_mm"] = 5.0
        if "temperature_c" not in work_df.columns:
            work_df["temperature_c"] = 28.0
        if "promo_active" not in work_df.columns:
            work_df["promo_active"] = 0

        metrics = self.ml.retrain_from_sales_dataframe(work_df, profile_id=store.profile_id)
        return {
            "rows_ingested": int(len(work_df)),
            "metrics": metrics,
        }
