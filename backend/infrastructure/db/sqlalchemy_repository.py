"""
SQLAlchemy implementation of Domain Repositories + Synthetic Dummy Seeder.
Works identically on XAMPP MySQL and SQLite fallback.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Dict, List, Optional
import uuid

import pandas as pd
from sqlalchemy import delete, desc, select
from sqlalchemy.orm import Session

from backend.domain.entities import (
    IngredientEntity,
    MenuEntity,
    OpnameAuditEntity,
    ProcurementRecommendationEntity,
    RecipeBOMEntity,
    StoreEntity,
)
from backend.domain.repositories import (
    IInventoryRepository,
    IOpnameAuditRepository,
    ISalesHistoryRepository,
    IStoreRepository,
)
from backend.infrastructure.db.models import (
    DailySalesHistoryModel,
    DailyStockOpnameModel,
    IngredientModel,
    MenuModel,
    ProcurementPlanModel,
    RecipeBOMModel,
    StoreModel,
    UserModel,
)
from ml_engine.data_generator.culinary_simulator import ProfileCatalog


class SQLAlchemyStoreRepository(IStoreRepository):
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_active_store(self) -> Optional[StoreEntity]:
        row = self.session.scalar(select(StoreModel).limit(1))
        if row is None:
            return None
        return StoreEntity(
            id=row.id,
            profile_id=row.profile_id,
            name=row.name,
            location=row.location,
        )

    def list_stores(self) -> List[StoreEntity]:
        rows = self.session.scalars(select(StoreModel)).all()
        return [
            StoreEntity(id=r.id, profile_id=r.profile_id, name=r.name, location=r.location)
            for r in rows
        ]


class SQLAlchemyInventoryRepository(IInventoryRepository):
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_ingredients(self, store_id: str) -> List[IngredientEntity]:
        rows = self.session.scalars(
            select(IngredientModel).where(IngredientModel.store_id == store_id)
        ).all()
        return [
            IngredientEntity(
                id=r.id,
                store_id=r.store_id,
                name=r.name,
                unit=r.unit,
                cost_per_unit=float(r.cost_per_unit),
                safety_stock=float(r.safety_stock),
                current_stock=float(r.current_stock),
                shelf_life_days=int(r.shelf_life_days),
                lead_time_days=int(r.lead_time_days),
                category=r.category,
            )
            for r in rows
        ]

    def get_menus(self, store_id: str) -> List[MenuEntity]:
        rows = self.session.scalars(
            select(MenuModel).where(MenuModel.store_id == store_id, MenuModel.is_active.is_(True))
        ).all()
        return [
            MenuEntity(
                id=r.id,
                store_id=r.store_id,
                name=r.name,
                category=r.category,
                price=float(r.price),
                base_demand=float(r.base_demand),
                is_active=bool(r.is_active),
            )
            for r in rows
        ]

    def get_boms(self, store_id: str) -> List[RecipeBOMEntity]:
        rows = self.session.scalars(
            select(RecipeBOMModel).where(RecipeBOMModel.store_id == store_id)
        ).all()
        return [
            RecipeBOMEntity(
                id=int(r.id),
                store_id=r.store_id,
                menu_id=r.menu_id,
                ingredient_id=r.ingredient_id,
                quantity_per_portion=float(r.quantity_per_portion),
            )
            for r in rows
        ]

    def update_ingredient_stock(self, ingredient_id: str, new_stock: float) -> None:
        row = self.session.get(IngredientModel, ingredient_id)
        if row is not None:
            row.current_stock = round(max(0.0, float(new_stock)), 2)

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
        convert_compatible_unit: bool = True,
    ) -> None:
        row = self.session.get(IngredientModel, ingredient_id)
        if row is None:
            raise ValueError(f"Bahan '{ingredient_id}' tidak ditemukan.")

        old_unit = row.unit.lower().strip()
        new_unit = unit.lower().strip()
        scale = 1.0
        if convert_compatible_unit and old_unit != new_unit:
            pair = (old_unit, new_unit)
            if pair in {("kg", "gram"), ("liter", "ml")}:
                scale = 1000.0
            elif pair in {("gram", "kg"), ("ml", "liter")}:
                scale = 0.001

        row.name = name.strip()
        row.unit = new_unit
        row.cost_per_unit = round(max(0.0, float(cost_per_unit)), 2)
        row.safety_stock = round(max(0.0, float(safety_stock)), 2)
        row.current_stock = round(max(0.0, float(current_stock)), 2)
        row.shelf_life_days = max(1, int(shelf_life_days))
        row.category = category.strip()

        if scale != 1.0:
            boms = self.session.scalars(
                select(RecipeBOMModel).where(RecipeBOMModel.ingredient_id == ingredient_id)
            ).all()
            for bom in boms:
                bom.quantity_per_portion = round(float(bom.quantity_per_portion) * scale, 4)

    def add_ingredient(
        self,
        store_id: str,
        name: str,
        unit: str,
        cost_per_unit: float,
        safety_stock: float,
        current_stock: float,
        shelf_life_days: int,
        category: str,
    ) -> IngredientEntity:
        ing_id = f"ing-{uuid.uuid4().hex[:8]}"
        row = IngredientModel(
            id=ing_id,
            store_id=store_id,
            name=name.strip(),
            unit=unit.strip().lower(),
            cost_per_unit=round(max(0.0, float(cost_per_unit)), 2),
            safety_stock=round(max(0.0, float(safety_stock)), 2),
            current_stock=round(max(0.0, float(current_stock)), 2),
            shelf_life_days=max(1, int(shelf_life_days)),
            lead_time_days=1,
            category=category.strip(),
        )
        self.session.add(row)
        self.session.flush()
        return IngredientEntity(
            id=row.id,
            store_id=row.store_id,
            name=row.name,
            unit=row.unit,
            cost_per_unit=float(row.cost_per_unit),
            safety_stock=float(row.safety_stock),
            current_stock=float(row.current_stock),
            shelf_life_days=int(row.shelf_life_days),
            lead_time_days=int(row.lead_time_days),
            category=row.category,
        )

    def update_bom_quantity(self, bom_id: int, new_quantity: float) -> None:
        row = self.session.get(RecipeBOMModel, bom_id)
        if row is not None and new_quantity > 0:
            row.quantity_per_portion = round(float(new_quantity), 4)


class SQLAlchemySalesHistoryRepository(ISalesHistoryRepository):
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_recent_sales_map(self, store_id: str, lookback_days: int = 35) -> Dict[str, List[float]]:
        rows = self.session.scalars(
            select(DailySalesHistoryModel)
            .where(DailySalesHistoryModel.store_id == store_id)
            .order_by(DailySalesHistoryModel.sale_date.asc())
        ).all()
        sales_map: Dict[str, List[float]] = {}
        for r in rows:
            sales_map.setdefault(r.menu_id, []).append(float(r.portions_sold))
        return {k: v[-lookback_days:] for k, v in sales_map.items()}

    def get_sales_dataframe(self, store_id: str) -> pd.DataFrame:
        rows = self.session.scalars(
            select(DailySalesHistoryModel)
            .where(DailySalesHistoryModel.store_id == store_id)
            .order_by(DailySalesHistoryModel.sale_date.asc())
        ).all()
        menus = {
            m.id: m
            for m in self.session.scalars(select(MenuModel).where(MenuModel.store_id == store_id)).all()
        }
        records = []
        for r in rows:
            m = menus.get(r.menu_id)
            dt = r.sale_date
            records.append(
                {
                    "date": dt.isoformat(),
                    "menu_id": r.menu_id,
                    "menu_name": m.name if m else r.menu_id,
                    "menu_category": m.category if m else "Umum",
                    "price": float(m.price) if m else 15000.0,
                    "portions_sold": int(r.portions_sold),
                    "day_of_week": dt.weekday(),
                    "day_of_month": dt.day,
                    "month": dt.month,
                    "is_weekend": int(dt.weekday() >= 5),
                    "is_holiday": int(r.is_holiday),
                    "is_payday": int(dt.day >= 25 or dt.day <= 4),
                    "rainfall_mm": float(r.rainfall_mm),
                    "temperature_c": float(r.temperature_c),
                    "promo_active": int(r.promo_active),
                }
            )
        return pd.DataFrame(records)

    def get_latest_daily_menu_sales(self, store_id: str) -> Dict[str, float]:
        latest_date = self.session.scalar(
            select(DailySalesHistoryModel.sale_date)
            .where(DailySalesHistoryModel.store_id == store_id)
            .order_by(desc(DailySalesHistoryModel.sale_date))
            .limit(1)
        )
        if latest_date is None:
            return {}
        rows = self.session.scalars(
            select(DailySalesHistoryModel).where(
                DailySalesHistoryModel.store_id == store_id,
                DailySalesHistoryModel.sale_date == latest_date,
            )
        ).all()
        return {r.menu_id: float(r.portions_sold) for r in rows}

    def get_sales_for_date(self, store_id: str, sale_date: str) -> Dict[str, int]:
        target_dt = date.fromisoformat(sale_date)
        rows = self.session.scalars(
            select(DailySalesHistoryModel).where(
                DailySalesHistoryModel.store_id == store_id,
                DailySalesHistoryModel.sale_date == target_dt,
            )
        ).all()
        return {r.menu_id: int(r.portions_sold) for r in rows}

    def get_daily_sales_history(
        self, store_id: str, days: int = 30, up_to_date: Optional[str] = None
    ) -> List[Dict[str, object]]:
        anchor = date.fromisoformat(up_to_date) if up_to_date else date.today()
        safe_days = max(1, min(int(days), 30))
        start_dt = anchor - timedelta(days=safe_days - 1)

        menus = self.session.scalars(
            select(MenuModel).where(MenuModel.store_id == store_id, MenuModel.is_active.is_(True))
        ).all()
        price_map = {m.id: float(m.price) for m in menus}

        rows = self.session.scalars(
            select(DailySalesHistoryModel).where(
                DailySalesHistoryModel.store_id == store_id,
                DailySalesHistoryModel.sale_date >= start_dt,
                DailySalesHistoryModel.sale_date <= anchor,
            )
        ).all()

        by_date: Dict[date, List[DailySalesHistoryModel]] = {}
        for r in rows:
            by_date.setdefault(r.sale_date, []).append(r)

        day_labels = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
        records: List[Dict[str, object]] = []
        for offset in range(safe_days):
            cur_dt = anchor - timedelta(days=offset)
            day_rows = by_date.get(cur_dt, [])
            menu_sales = {m.id: 0 for m in menus}
            rainfall = 0.0
            temp = 28.0
            is_holiday = False
            promo_active = False

            for r in day_rows:
                menu_sales[r.menu_id] = int(r.portions_sold)
                rainfall = float(r.rainfall_mm)
                temp = float(r.temperature_c)
                is_holiday = bool(r.is_holiday)
                promo_active = bool(r.promo_active)

            total_portions = sum(menu_sales.values())
            total_revenue = round(
                sum(qty * price_map.get(mid, 0.0) for mid, qty in menu_sales.items()), 0
            )
            records.append(
                {
                    "date": cur_dt.isoformat(),
                    "day_name": day_labels[cur_dt.weekday()],
                    "is_today": cur_dt == anchor,
                    "has_record": len(day_rows) > 0,
                    "total_portions": total_portions,
                    "total_revenue_rp": total_revenue,
                    "rainfall_mm": rainfall,
                    "temperature_c": temp,
                    "is_holiday": is_holiday,
                    "promo_active": promo_active,
                    "menu_sales": menu_sales,
                }
            )
        return records

    def upsert_daily_sales(
        self,
        store_id: str,
        sale_date: str,
        menu_portions: Dict[str, int],
        rainfall_mm: float = 10.0,
        temperature_c: float = 28.0,
        is_holiday: bool = False,
        promo_active: bool = False,
    ) -> None:
        target_dt = date.fromisoformat(sale_date)
        self.session.execute(
            delete(DailySalesHistoryModel).where(
                DailySalesHistoryModel.store_id == store_id,
                DailySalesHistoryModel.sale_date == target_dt,
            )
        )
        for menu_id, portions in menu_portions.items():
            self.session.add(
                DailySalesHistoryModel(
                    store_id=store_id,
                    sale_date=target_dt,
                    menu_id=menu_id,
                    portions_sold=max(0, int(portions)),
                    rainfall_mm=float(rainfall_mm),
                    temperature_c=float(temperature_c),
                    is_holiday=bool(is_holiday),
                    promo_active=bool(promo_active),
                )
            )


class SQLAlchemyOpnameAuditRepository(IOpnameAuditRepository):
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_latest_opnames(self, store_id: str, limit: int = 24) -> List[OpnameAuditEntity]:
        rows = self.session.scalars(
            select(DailyStockOpnameModel)
            .where(DailyStockOpnameModel.store_id == store_id)
            .order_by(desc(DailyStockOpnameModel.opname_date), desc(DailyStockOpnameModel.id))
            .limit(limit)
        ).all()
        return self._map_opname_rows(store_id, rows)

    def get_opnames_by_days(self, store_id: str, days: int = 30) -> List[OpnameAuditEntity]:
        latest_date = self.session.scalar(
            select(DailyStockOpnameModel.opname_date)
            .where(DailyStockOpnameModel.store_id == store_id)
            .order_by(desc(DailyStockOpnameModel.opname_date))
            .limit(1)
        )
        if latest_date is None:
            return []
        cutoff = latest_date - timedelta(days=max(0, days - 1))
        rows = self.session.scalars(
            select(DailyStockOpnameModel)
            .where(
                DailyStockOpnameModel.store_id == store_id,
                DailyStockOpnameModel.opname_date >= cutoff,
            )
            .order_by(DailyStockOpnameModel.opname_date.asc(), DailyStockOpnameModel.id.asc())
        ).all()
        return self._map_opname_rows(store_id, rows)

    def _map_opname_rows(
        self, store_id: str, rows: List[DailyStockOpnameModel]
    ) -> List[OpnameAuditEntity]:
        ing_map = {
            i.id: i
            for i in self.session.scalars(select(IngredientModel).where(IngredientModel.store_id == store_id)).all()
        }
        audits: List[OpnameAuditEntity] = []
        for r in rows:
            ing = ing_map.get(r.ingredient_id)
            cost = float(ing.cost_per_unit) if ing else 0.0
            audits.append(
                OpnameAuditEntity(
                    date=r.opname_date.isoformat(),
                    ingredient_id=r.ingredient_id,
                    ingredient_name=ing.name if ing else r.ingredient_id,
                    unit=ing.unit if ing else "unit",
                    opening_stock=float(r.opening_stock),
                    restock_qty=float(r.restock_qty),
                    theoretical_usage=float(r.theoretical_usage),
                    expected_closing=float(r.expected_closing),
                    actual_remaining=float(r.actual_remaining),
                    variance_qty=float(r.variance_qty),
                    variance_pct=float(r.variance_pct),
                    shrinkage_loss_rp=round(max(0.0, -float(r.variance_qty)) * cost, 0),
                    audit_status=r.audit_status,
                    recorded_by=r.recorded_by,
                    recorded_at=r.recorded_at.isoformat() if r.recorded_at else None,
                )
            )
        return audits

    def save_opname_audits(self, store_id: str, audits: List[OpnameAuditEntity]) -> None:
        for a in audits:
            self.session.add(
                DailyStockOpnameModel(
                    store_id=store_id,
                    opname_date=date.fromisoformat(a.date),
                    ingredient_id=a.ingredient_id,
                    opening_stock=a.opening_stock,
                    restock_qty=a.restock_qty,
                    theoretical_usage=a.theoretical_usage,
                    expected_closing=a.expected_closing,
                    actual_remaining=a.actual_remaining,
                    variance_qty=a.variance_qty,
                    variance_pct=a.variance_pct,
                    audit_status=a.audit_status,
                    recorded_by=a.recorded_by,
                    recorded_at=datetime.utcnow(),
                )
            )

    def save_procurement_plans(
        self, store_id: str, plan_date: str, plans: List[ProcurementRecommendationEntity]
    ) -> None:
        target_dt = date.fromisoformat(plan_date)
        self.session.execute(
            delete(ProcurementPlanModel).where(
                ProcurementPlanModel.store_id == store_id,
                ProcurementPlanModel.plan_date == target_dt,
            )
        )
        for p in plans:
            self.session.add(
                ProcurementPlanModel(
                    store_id=store_id,
                    plan_date=target_dt,
                    ingredient_id=p.ingredient_id,
                    gross_forecast_need=p.gross_forecast_need,
                    dynamic_safety_stock=p.dynamic_safety_stock,
                    current_stock=p.current_stock,
                    net_recommendation=p.net_recommendation,
                    risk_class=p.risk_class,
                    risk_confidence=p.risk_confidence,
                    action_status=p.action_status,
                    estimated_cost=p.estimated_cost,
                    capital_saved=p.capital_saved,
                    reason=p.reason,
                )
            )


def seed_database_from_profile(
    session: Session,
    catalog: ProfileCatalog,
    sales_df: pd.DataFrame,
    inventory_df: pd.DataFrame,
    store_id: str = "store-sandbox-01",
) -> None:
    """Reset and populate database tables with realistic dummy data for the selected profile."""
    # Clean existing tables in safe dependency order
    session.execute(delete(ProcurementPlanModel))
    session.execute(delete(DailyStockOpnameModel))
    session.execute(delete(DailySalesHistoryModel))
    session.execute(delete(RecipeBOMModel))
    session.execute(delete(MenuModel))
    session.execute(delete(IngredientModel))
    session.execute(delete(UserModel))
    session.execute(delete(StoreModel))
    session.flush()

    session.add(
        StoreModel(
            id=store_id,
            profile_id=catalog.profile_id,
            name=catalog.store_name,
            location=catalog.location,
        )
    )
    session.add_all(
        [
            UserModel(
                id="user-owner",
                store_id=store_id,
                email="owner@sisabijak.local",
                full_name="Manajer Operasional",
                role="OWNER",
            ),
            UserModel(
                id="user-staff",
                store_id=store_id,
                email="staff@sisabijak.local",
                full_name="Staf Dapur Closing",
                role="STAFF",
            ),
        ]
    )

    for ing in catalog.ingredients:
        session.add(
            IngredientModel(
                id=ing["id"],
                store_id=store_id,
                name=ing["name"],
                unit=ing["unit"],
                cost_per_unit=ing["cost_per_unit"],
                safety_stock=ing["safety_stock"],
                current_stock=ing["initial_stock"],
                shelf_life_days=ing["shelf_life_days"],
                lead_time_days=ing["lead_time_days"],
                category=ing["category"],
            )
        )

    for m in catalog.menus:
        session.add(
            MenuModel(
                id=m["id"],
                store_id=store_id,
                name=m["name"],
                category=m["category"],
                price=m["price"],
                base_demand=m["base_demand"],
                is_active=True,
            )
        )
    session.flush()

    for bom in catalog.recipe_boms:
        session.add(
            RecipeBOMModel(
                store_id=store_id,
                menu_id=bom["menu_id"],
                ingredient_id=bom["ingredient_id"],
                quantity_per_portion=bom["quantity_per_portion"],
            )
        )

    # Bulk insert 365 days sales history
    sales_objs = [
        DailySalesHistoryModel(
            store_id=store_id,
            sale_date=date.fromisoformat(str(r["date"])),
            menu_id=str(r["menu_id"]),
            portions_sold=int(r["portions_sold"]),
            rainfall_mm=float(r["rainfall_mm"]),
            temperature_c=float(r["temperature_c"]),
            is_holiday=bool(r["is_holiday"]),
            promo_active=bool(r["promo_active"]),
        )
        for r in sales_df.to_dict(orient="records")
    ]
    session.bulk_save_objects(sales_objs)

    # Seed latest 30 days of stock opname audit log
    recent_dates = sorted(inventory_df["date"].unique())[-30:]
    recent_inv = inventory_df[inventory_df["date"].isin(recent_dates)]
    opname_objs = []
    for r in recent_inv.to_dict(orient="records"):
        var_pct = float(r["variance_pct"])
        if abs(var_pct) >= 15.0:
            status = "ANOMALY_LEAKAGE"
        elif abs(var_pct) >= 7.0:
            status = "WARNING_DRIFT"
        else:
            status = "NORMAL"

        opname_objs.append(
            DailyStockOpnameModel(
                store_id=store_id,
                opname_date=date.fromisoformat(str(r["date"])),
                ingredient_id=str(r["ingredient_id"]),
                opening_stock=float(r["opening_stock"]),
                restock_qty=float(r["restock_qty"]),
                theoretical_usage=float(r["theoretical_usage"]),
                expected_closing=float(r["expected_closing_stock"]),
                actual_remaining=float(r["actual_closing_stock"]),
                variance_qty=float(r["variance_qty"]),
                variance_pct=var_pct,
                audit_status=status,
                recorded_by="Simulasi Closing Shift",
            )
        )
    session.bulk_save_objects(opname_objs)
    session.flush()
