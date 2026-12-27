"""
SQLAlchemy ORM Models matching `database/xampp_mysql.sql` 1-to-1.
Compatible with both XAMPP MySQL/MariaDB and SQLite fallback.
"""

from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class StoreModel(Base):
    __tablename__ = "stores"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    profile_id: Mapped[str] = mapped_column(String(64), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)


class UserModel(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    store_id: Mapped[str] = mapped_column(String(64), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False)
    email: Mapped[str] = mapped_column(String(191), unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="OWNER")


class IngredientModel(Base):
    __tablename__ = "ingredients"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    store_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stores.id", ondelete="CASCADE"), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    unit: Mapped[str] = mapped_column(String(32), nullable=False)
    cost_per_unit: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    safety_stock: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    current_stock: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    shelf_life_days: Mapped[int] = mapped_column(Integer, nullable=False, default=7)
    lead_time_days: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    category: Mapped[str] = mapped_column(String(64), nullable=False, default="perishable")


class MenuModel(Base):
    __tablename__ = "menus"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    store_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stores.id", ondelete="CASCADE"), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    price: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    base_demand: Mapped[float] = mapped_column(Float, nullable=False, default=30.0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class RecipeBOMModel(Base):
    __tablename__ = "recipe_boms"
    __table_args__ = (UniqueConstraint("menu_id", "ingredient_id", name="uq_menu_ingredient"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    store_id: Mapped[str] = mapped_column(String(64), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False)
    menu_id: Mapped[str] = mapped_column(String(64), ForeignKey("menus.id", ondelete="CASCADE"), nullable=False)
    ingredient_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("ingredients.id", ondelete="CASCADE"), nullable=False
    )
    quantity_per_portion: Mapped[float] = mapped_column(Float, nullable=False)


class DailySalesHistoryModel(Base):
    __tablename__ = "daily_sales_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    store_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stores.id", ondelete="CASCADE"), index=True, nullable=False
    )
    sale_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    menu_id: Mapped[str] = mapped_column(String(64), ForeignKey("menus.id", ondelete="CASCADE"), nullable=False)
    portions_sold: Mapped[int] = mapped_column(Integer, nullable=False)
    rainfall_mm: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    temperature_c: Mapped[float] = mapped_column(Float, nullable=False, default=28.0)
    is_holiday: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    promo_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)


class DailyStockOpnameModel(Base):
    __tablename__ = "daily_stock_opnames"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    store_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stores.id", ondelete="CASCADE"), index=True, nullable=False
    )
    opname_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    ingredient_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("ingredients.id", ondelete="CASCADE"), nullable=False
    )
    opening_stock: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    restock_qty: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    theoretical_usage: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    expected_closing: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    actual_remaining: Mapped[float] = mapped_column(Float, nullable=False)
    variance_qty: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    variance_pct: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    audit_status: Mapped[str] = mapped_column(String(32), nullable=False, default="NORMAL")
    recorded_by: Mapped[str] = mapped_column(String(100), nullable=False, default="Kitchen Staff")
    recorded_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)


class ProcurementPlanModel(Base):
    __tablename__ = "procurement_plans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    store_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stores.id", ondelete="CASCADE"), index=True, nullable=False
    )
    plan_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    ingredient_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("ingredients.id", ondelete="CASCADE"), nullable=False
    )
    gross_forecast_need: Mapped[float] = mapped_column(Float, nullable=False)
    dynamic_safety_stock: Mapped[float] = mapped_column(Float, nullable=False)
    current_stock: Mapped[float] = mapped_column(Float, nullable=False)
    net_recommendation: Mapped[float] = mapped_column(Float, nullable=False)
    risk_class: Mapped[str] = mapped_column(String(32), nullable=False)
    risk_confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    action_status: Mapped[str] = mapped_column(String(32), nullable=False)
    estimated_cost: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    capital_saved: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    reason: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
