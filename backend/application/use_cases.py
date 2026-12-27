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
            horizon_days=safe_horizon,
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

    def get_editable_sales_history(self, days: int = 30) -> Dict[str, Any]:
        store = self.stores.get_active_store()
        if store is None:
            raise RuntimeError("No active store found.")

        safe_days = max(1, min(int(days), 30))
        today = date.today()
        min_date = today - timedelta(days=safe_days - 1)
        tomorrow = today + timedelta(days=1)
        history = self.sales.get_daily_sales_history(
            store_id=store.id,
            days=safe_days,
            up_to_date=today.isoformat(),
        )
        return {
            "today": today.isoformat(),
            "tomorrow": tomorrow.isoformat(),
            "min_editable_date": min_date.isoformat(),
            "max_editable_date": today.isoformat(),
            "max_window_days": safe_days,
            "history": history,
        }

    def submit_sales_simulation(
        self,
        sales: Dict[str, int],
        sale_date: str | None = None,
        rainfall_mm: float = 10.0,
        temperature_c: float = 28.0,
        is_holiday: bool = False,
        promo_active: bool = False,
        deduct_stock: bool = True,
        horizon_days: int = 7,
    ) -> Dict[str, Any]:
        store = self.stores.get_active_store()
        if store is None:
            raise RuntimeError("No active store found.")

        today = date.today()
        min_allowed_dt = today - timedelta(days=29)
        target_sale_date = sale_date or today.isoformat()
        target_dt = date.fromisoformat(target_sale_date)

        if target_dt > today:
            raise ValueError(
                f"Tanggal {target_sale_date} adalah masa depan (masih berupa prediksi) dan tidak dapat diedit. "
                f"Anda hanya dapat mengedit penjualan hingga hari ini ({today.isoformat()})."
            )
        if target_dt < min_allowed_dt:
            raise ValueError(
                f"Hanya catatan penjualan 30 hari terakhir ({min_allowed_dt.isoformat()} s/d {today.isoformat()}) yang dapat diedit."
            )

        menus = self.inventory.get_menus(store.id)
        ingredients = self.inventory.get_ingredients(store.id)
        boms = self.inventory.get_boms(store.id)
        menu_by_id = {m.id: m for m in menus}

        previous_sales = self.sales.get_sales_for_date(store.id, target_sale_date)
        normalized_sales: Dict[str, int] = {}
        for m in menus:
            qty = max(0, int(sales.get(m.id, 0)))
            normalized_sales[m.id] = qty

        total_portions = sum(normalized_sales.values())
        previous_total_portions = sum(previous_sales.get(m.id, 0) for m in menus)

        # 1. Per-menu sales breakdown & delta vs previous record
        sold_menus: List[Dict[str, Any]] = []
        total_revenue_rp = 0.0
        previous_revenue_rp = 0.0
        for m in menus:
            qty = normalized_sales[m.id]
            prev_qty = int(previous_sales.get(m.id, 0))
            revenue = round(qty * m.price, 0)
            prev_rev = round(prev_qty * m.price, 0)
            total_revenue_rp += revenue
            previous_revenue_rp += prev_rev
            sold_menus.append(
                {
                    "menu_id": m.id,
                    "menu_name": m.name,
                    "category": m.category,
                    "previous_portions": prev_qty,
                    "portions_sold": qty,
                    "delta_portions": qty - prev_qty,
                    "unit_price": m.price,
                    "revenue_rp": revenue,
                }
            )

        # 2. Reverse-BOM ingredient consumption (both full day & delta vs previous record)
        total_usage_by_ing: Dict[str, float] = {}
        delta_usage_by_ing: Dict[str, float] = {}
        for bom in boms:
            if bom.menu_id in menu_by_id:
                new_p = normalized_sales.get(bom.menu_id, 0)
                old_p = int(previous_sales.get(bom.menu_id, 0))
                delta_p = new_p - old_p
                if new_p > 0:
                    total_usage_by_ing[bom.ingredient_id] = (
                        total_usage_by_ing.get(bom.ingredient_id, 0.0) + new_p * bom.quantity_per_portion
                    )
                if delta_p != 0:
                    delta_usage_by_ing[bom.ingredient_id] = (
                        delta_usage_by_ing.get(bom.ingredient_id, 0.0) + delta_p * bom.quantity_per_portion
                    )

        ingredient_deductions: List[Dict[str, Any]] = []
        total_cogs_rp = 0.0
        for ing in ingredients:
            day_used_qty = round(total_usage_by_ing.get(ing.id, 0.0), 3)
            delta_used_qty = round(delta_usage_by_ing.get(ing.id, 0.0), 3)
            total_cogs_rp += round(day_used_qty * ing.cost_per_unit, 0)

            if day_used_qty <= 0 and delta_used_qty == 0:
                continue

            stock_before = round(ing.current_stock, 2)
            # Adjust stock strictly by delta so editing an already-recorded day never double-deducts
            stock_after = (
                round(max(0.0, stock_before - delta_used_qty), 2) if deduct_stock else stock_before
            )
            shortfall_qty = round(max(0.0, delta_used_qty - stock_before), 2) if delta_used_qty > 0 else 0.0

            if deduct_stock and delta_used_qty != 0:
                self.inventory.update_ingredient_stock(ing.id, stock_after)

            ingredient_deductions.append(
                {
                    "ingredient_id": ing.id,
                    "ingredient_name": ing.name,
                    "unit": ing.unit,
                    "stock_before": stock_before,
                    "used_qty": round(day_used_qty, 2),
                    "delta_used_qty": round(delta_used_qty, 2),
                    "stock_after": stock_after,
                    "shortfall_qty": shortfall_qty,
                    "used_cost_rp": round(day_used_qty * ing.cost_per_unit, 0),
                    "safety_stock": round(ing.safety_stock, 2),
                    "is_low_after": stock_after <= ing.safety_stock,
                }
            )

        # 3. Record/update daily sales into sales history
        self.sales.upsert_daily_sales(
            store_id=store.id,
            sale_date=target_sale_date,
            menu_portions=normalized_sales,
            rainfall_mm=rainfall_mm,
            temperature_c=temperature_c,
            is_holiday=is_holiday,
            promo_active=promo_active,
        )
        self.session.flush()

        dashboard = self.get_dashboard_state(
            rainfall_mm=rainfall_mm,
            temperature_c=temperature_c,
            is_holiday=is_holiday,
            promo_active=promo_active,
            horizon_days=horizon_days,
        )
        history_payload = self.get_editable_sales_history(days=30)

        return {
            "summary": {
                "sale_date": target_sale_date,
                "previous_total_portions": previous_total_portions,
                "total_portions": total_portions,
                "delta_portions": total_portions - previous_total_portions,
                "previous_revenue_rp": round(previous_revenue_rp, 0),
                "total_revenue_rp": round(total_revenue_rp, 0),
                "total_cogs_rp": round(total_cogs_rp, 0),
                "estimated_gross_profit_rp": round(total_revenue_rp - total_cogs_rp, 0),
                "stock_deducted": deduct_stock,
                "sold_menus": sold_menus,
                "ingredient_deductions": ingredient_deductions,
            },
            "history": history_payload,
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
