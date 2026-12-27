"""
Abstract Repository Interfaces (Dependency Inversion Principle).
Domain and Application layers depend exclusively on these interfaces.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Dict, List, Optional

import pandas as pd

from backend.domain.entities import (
    IngredientEntity,
    MenuEntity,
    OpnameAuditEntity,
    ProcurementRecommendationEntity,
    RecipeBOMEntity,
    StoreEntity,
)


class IStoreRepository(ABC):
    @abstractmethod
    def get_active_store(self) -> Optional[StoreEntity]:
        raise NotImplementedError

    @abstractmethod
    def list_stores(self) -> List[StoreEntity]:
        raise NotImplementedError


class IInventoryRepository(ABC):
    @abstractmethod
    def get_ingredients(self, store_id: str) -> List[IngredientEntity]:
        raise NotImplementedError

    @abstractmethod
    def get_menus(self, store_id: str) -> List[MenuEntity]:
        raise NotImplementedError

    @abstractmethod
    def get_boms(self, store_id: str) -> List[RecipeBOMEntity]:
        raise NotImplementedError

    @abstractmethod
    def update_ingredient_stock(self, ingredient_id: str, new_stock: float) -> None:
        raise NotImplementedError

    @abstractmethod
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
        raise NotImplementedError

    @abstractmethod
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
        raise NotImplementedError

    @abstractmethod
    def update_bom_quantity(self, bom_id: int, new_quantity: float) -> None:
        raise NotImplementedError


class ISalesHistoryRepository(ABC):
    @abstractmethod
    def get_recent_sales_map(self, store_id: str, lookback_days: int = 35) -> Dict[str, List[float]]:
        raise NotImplementedError

    @abstractmethod
    def get_sales_dataframe(self, store_id: str) -> pd.DataFrame:
        raise NotImplementedError

    @abstractmethod
    def get_latest_daily_menu_sales(self, store_id: str) -> Dict[str, float]:
        raise NotImplementedError

    @abstractmethod
    def get_sales_for_date(self, store_id: str, sale_date: str) -> Dict[str, int]:
        raise NotImplementedError

    @abstractmethod
    def get_daily_sales_history(
        self, store_id: str, days: int = 30, up_to_date: Optional[str] = None
    ) -> List[Dict[str, object]]:
        raise NotImplementedError

    @abstractmethod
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
        raise NotImplementedError


class IOpnameAuditRepository(ABC):
    @abstractmethod
    def get_latest_opnames(self, store_id: str, limit: int = 20) -> List[OpnameAuditEntity]:
        raise NotImplementedError

    @abstractmethod
    def get_opnames_by_days(self, store_id: str, days: int = 30) -> List[OpnameAuditEntity]:
        raise NotImplementedError

    @abstractmethod
    def save_opname_audits(self, store_id: str, audits: List[OpnameAuditEntity]) -> None:
        raise NotImplementedError

    @abstractmethod
    def save_procurement_plans(
        self, store_id: str, plan_date: str, plans: List[ProcurementRecommendationEntity]
    ) -> None:
        raise NotImplementedError
