"""
==========================================================================
TAHAP 1 — DATA DUMMY & SIMULATOR OPERASIONAL KULINER (SISA-BIJAK)
==========================================================================
Apa proses di file ini?
    Membuat data historis realistis selama 365 hari untuk 2 contoh profil usaha:
    1) `artisan_bakery` — Artisan Bakery & Pastry — Cabang Pusat
    2) `coffee_bar`     — Kedai Kopi & Beverage Bar — Cabang Kota

Apa hasil / outputnya?
    1) `sales_df`     -> Tabel penjualan harian per menu (porsi terjual, cuaca, libur, promo)
    2) `inventory_df` -> Tabel kondisi stok harian per bahan baku + label 4 kelas risiko
    3) `catalog`      -> Daftar menu, bahan baku, dan takaran resep (BOM) usaha tersebut
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd


@dataclass(frozen=True)
class ProfileCatalog:
    """Katalog menu, bahan baku, dan resep (BOM) untuk satu profil UMKM."""

    profile_id: str
    store_name: str
    location: str
    ingredients: List[dict]
    menus: List[dict]
    recipe_boms: List[dict]


BUSINESS_PROFILES: Dict[str, ProfileCatalog] = {
    "coffee_bar": ProfileCatalog(
        profile_id="coffee_bar",
        store_name="Kedai Kopi & Beverage Bar — Cabang Kota",
        location="Kawasan Perkantoran & Kampus",
        ingredients=[
            {
                "id": "ing-fresh-milk",
                "name": "Susu Fresh Milk Pasteurisasi",
                "unit": "liter",
                "cost_per_unit": 22000.0,
                "shelf_life_days": 4,
                "lead_time_days": 1,
                "initial_stock": 11.0,
                "safety_stock": 6.5,
                "category": "dairy",
            },
            {
                "id": "ing-oat-milk",
                "name": "Oat Milk Barista Edition",
                "unit": "liter",
                "cost_per_unit": 42000.0,
                "shelf_life_days": 7,
                "lead_time_days": 2,
                "initial_stock": 48.0,
                "safety_stock": 3.5,
                "category": "dairy",
            },
            {
                "id": "ing-whipping-cream",
                "name": "Dairy Whipping Cream Cair",
                "unit": "liter",
                "cost_per_unit": 68000.0,
                "shelf_life_days": 5,
                "lead_time_days": 1,
                "initial_stock": 8.5,
                "safety_stock": 1.2,
                "category": "dairy",
            },
            {
                "id": "ing-beans",
                "name": "Biji Kopi Arabica Espresso Blend",
                "unit": "kg",
                "cost_per_unit": 185000.0,
                "shelf_life_days": 45,
                "lead_time_days": 2,
                "initial_stock": 3.2,
                "safety_stock": 2.0,
                "category": "dry",
            },
            {
                "id": "ing-aren",
                "name": "Sirup Gula Aren Organik",
                "unit": "liter",
                "cost_per_unit": 38000.0,
                "shelf_life_days": 30,
                "lead_time_days": 2,
                "initial_stock": 2.4,
                "safety_stock": 1.5,
                "category": "condiment",
            },
            {
                "id": "ing-matcha",
                "name": "Bubuk Matcha Ceremonial Grade",
                "unit": "kg",
                "cost_per_unit": 480000.0,
                "shelf_life_days": 60,
                "lead_time_days": 3,
                "initial_stock": 0.45,
                "safety_stock": 0.15,
                "category": "dry",
            },
            {
                "id": "ing-caramel",
                "name": "Sirup Salted Caramel",
                "unit": "liter",
                "cost_per_unit": 95000.0,
                "shelf_life_days": 90,
                "lead_time_days": 3,
                "initial_stock": 3.6,
                "safety_stock": 0.6,
                "category": "condiment",
            },
            {
                "id": "ing-cocoa",
                "name": "Dark Cocoa Powder 22%",
                "unit": "kg",
                "cost_per_unit": 140000.0,
                "shelf_life_days": 90,
                "lead_time_days": 2,
                "initial_stock": 1.2,
                "safety_stock": 0.6,
                "category": "dry",
            },
        ],
        menus=[
            {
                "id": "menu-kopi-aren",
                "name": "Es Kopi Susu Gula Aren",
                "category": "Minuman Kopi",
                "price": 22000.0,
                "base_demand": 82.0,
                "rain_sensitivity": -0.16,
                "weekend_lift": 1.28,
                "is_cold_drink": True,
            },
            {
                "id": "menu-hot-latte",
                "name": "Hot Caffe Latte",
                "category": "Minuman Kopi",
                "price": 26000.0,
                "base_demand": 44.0,
                "rain_sensitivity": 0.24,
                "weekend_lift": 1.32,
                "is_cold_drink": False,
            },
            {
                "id": "menu-oat-matcha",
                "name": "Iced Oat Matcha Latte",
                "category": "Non-Kopi",
                "price": 32000.0,
                "base_demand": 36.0,
                "rain_sensitivity": -0.10,
                "weekend_lift": 1.45,
                "is_cold_drink": True,
            },
            {
                "id": "menu-caramel-macchiato",
                "name": "Caramel Cream Macchiato",
                "category": "Signature",
                "price": 34000.0,
                "base_demand": 30.0,
                "rain_sensitivity": 0.08,
                "weekend_lift": 1.40,
                "is_cold_drink": False,
            },
            {
                "id": "menu-dark-choco",
                "name": "Signature Belgian Chocolate",
                "category": "Non-Kopi",
                "price": 28000.0,
                "base_demand": 34.0,
                "rain_sensitivity": 0.20,
                "weekend_lift": 1.35,
                "is_cold_drink": False,
            },
        ],
        recipe_boms=[
            {"menu_id": "menu-kopi-aren", "ingredient_id": "ing-beans", "quantity_per_portion": 0.018},
            {"menu_id": "menu-kopi-aren", "ingredient_id": "ing-fresh-milk", "quantity_per_portion": 0.140},
            {"menu_id": "menu-kopi-aren", "ingredient_id": "ing-aren", "quantity_per_portion": 0.025},
            {"menu_id": "menu-hot-latte", "ingredient_id": "ing-beans", "quantity_per_portion": 0.018},
            {"menu_id": "menu-hot-latte", "ingredient_id": "ing-fresh-milk", "quantity_per_portion": 0.180},
            {"menu_id": "menu-oat-matcha", "ingredient_id": "ing-matcha", "quantity_per_portion": 0.005},
            {"menu_id": "menu-oat-matcha", "ingredient_id": "ing-oat-milk", "quantity_per_portion": 0.160},
            {"menu_id": "menu-oat-matcha", "ingredient_id": "ing-aren", "quantity_per_portion": 0.015},
            {"menu_id": "menu-caramel-macchiato", "ingredient_id": "ing-beans", "quantity_per_portion": 0.018},
            {"menu_id": "menu-caramel-macchiato", "ingredient_id": "ing-fresh-milk", "quantity_per_portion": 0.130},
            {"menu_id": "menu-caramel-macchiato", "ingredient_id": "ing-caramel", "quantity_per_portion": 0.020},
            {"menu_id": "menu-caramel-macchiato", "ingredient_id": "ing-whipping-cream", "quantity_per_portion": 0.035},
            {"menu_id": "menu-dark-choco", "ingredient_id": "ing-cocoa", "quantity_per_portion": 0.022},
            {"menu_id": "menu-dark-choco", "ingredient_id": "ing-oat-milk", "quantity_per_portion": 0.120},
            {"menu_id": "menu-dark-choco", "ingredient_id": "ing-whipping-cream", "quantity_per_portion": 0.030},
        ],
    ),
    "artisan_bakery": ProfileCatalog(
        profile_id="artisan_bakery",
        store_name="Artisan Bakery & Pastry — Cabang Pusat",
        location="Distrik Kuliner & Perumahan",
        ingredients=[
            {
                "id": "ing-flour",
                "name": "Tepung Terigu Protein Tinggi",
                "unit": "kg",
                "cost_per_unit": 16500.0,
                "shelf_life_days": 90,
                "lead_time_days": 2,
                "initial_stock": 14.0,
                "safety_stock": 8.0,
                "category": "dry",
            },
            {
                "id": "ing-butter",
                "name": "Unsalted Butter Laminating",
                "unit": "kg",
                "cost_per_unit": 155000.0,
                "shelf_life_days": 14,
                "lead_time_days": 2,
                "initial_stock": 5.5,
                "safety_stock": 3.5,
                "category": "dairy",
            },
            {
                "id": "ing-cream-cheese",
                "name": "Cream Cheese Block Premium",
                "unit": "kg",
                "cost_per_unit": 135000.0,
                "shelf_life_days": 7,
                "lead_time_days": 2,
                "initial_stock": 12.5,
                "safety_stock": 2.0,
                "category": "dairy",
            },
            {
                "id": "ing-heavy-cream",
                "name": "Heavy Whipping Cream 35%",
                "unit": "liter",
                "cost_per_unit": 72000.0,
                "shelf_life_days": 5,
                "lead_time_days": 1,
                "initial_stock": 10.5,
                "safety_stock": 2.0,
                "category": "dairy",
            },
            {
                "id": "ing-eggs",
                "name": "Telur Ayam Omega Segar",
                "unit": "kg",
                "cost_per_unit": 32000.0,
                "shelf_life_days": 10,
                "lead_time_days": 1,
                "initial_stock": 4.0,
                "safety_stock": 3.0,
                "category": "perishable",
            },
            {
                "id": "ing-couverture",
                "name": "Dark Chocolate Couverture 54%",
                "unit": "kg",
                "cost_per_unit": 175000.0,
                "shelf_life_days": 90,
                "lead_time_days": 3,
                "initial_stock": 7.5,
                "safety_stock": 1.5,
                "category": "dry",
            },
            {
                "id": "ing-sugar",
                "name": "Gula Kastor Halus",
                "unit": "kg",
                "cost_per_unit": 20000.0,
                "shelf_life_days": 120,
                "lead_time_days": 2,
                "initial_stock": 9.0,
                "safety_stock": 4.0,
                "category": "dry",
            },
            {
                "id": "ing-yeast",
                "name": "Ragi Instan & Bread Improver",
                "unit": "kg",
                "cost_per_unit": 110000.0,
                "shelf_life_days": 60,
                "lead_time_days": 2,
                "initial_stock": 0.45,
                "safety_stock": 0.30,
                "category": "dry",
            },
        ],
        menus=[
            {
                "id": "menu-butter-croissant",
                "name": "Classic French Butter Croissant",
                "category": "Pastry",
                "price": 26000.0,
                "base_demand": 58.0,
                "rain_sensitivity": 0.14,
                "weekend_lift": 1.45,
                "is_cold_drink": False,
            },
            {
                "id": "menu-pain-choco",
                "name": "Pain au Chocolat Couverture",
                "category": "Pastry",
                "price": 30000.0,
                "base_demand": 42.0,
                "rain_sensitivity": 0.16,
                "weekend_lift": 1.42,
                "is_cold_drink": False,
            },
            {
                "id": "menu-burnt-cheesecake",
                "name": "Basque Burnt Cheesecake (Slice)",
                "category": "Dessert",
                "price": 38000.0,
                "base_demand": 34.0,
                "rain_sensitivity": 0.10,
                "weekend_lift": 1.50,
                "is_cold_drink": False,
            },
            {
                "id": "menu-brioche-loaf",
                "name": "Artisan Brioche Milk Loaf",
                "category": "Bread",
                "price": 36000.0,
                "base_demand": 28.0,
                "rain_sensitivity": 0.18,
                "weekend_lift": 1.35,
                "is_cold_drink": False,
            },
            {
                "id": "menu-choco-bomboloni",
                "name": "Dark Choco Cream Bomboloni",
                "category": "Donat Artisan",
                "price": 24000.0,
                "base_demand": 46.0,
                "rain_sensitivity": 0.12,
                "weekend_lift": 1.40,
                "is_cold_drink": False,
            },
        ],
        recipe_boms=[
            {"menu_id": "menu-butter-croissant", "ingredient_id": "ing-flour", "quantity_per_portion": 0.065},
            {"menu_id": "menu-butter-croissant", "ingredient_id": "ing-butter", "quantity_per_portion": 0.038},
            {"menu_id": "menu-butter-croissant", "ingredient_id": "ing-sugar", "quantity_per_portion": 0.008},
            {"menu_id": "menu-butter-croissant", "ingredient_id": "ing-yeast", "quantity_per_portion": 0.002},
            {"menu_id": "menu-butter-croissant", "ingredient_id": "ing-eggs", "quantity_per_portion": 0.012},
            {"menu_id": "menu-pain-choco", "ingredient_id": "ing-flour", "quantity_per_portion": 0.065},
            {"menu_id": "menu-pain-choco", "ingredient_id": "ing-butter", "quantity_per_portion": 0.035},
            {"menu_id": "menu-pain-choco", "ingredient_id": "ing-couverture", "quantity_per_portion": 0.024},
            {"menu_id": "menu-pain-choco", "ingredient_id": "ing-sugar", "quantity_per_portion": 0.008},
            {"menu_id": "menu-pain-choco", "ingredient_id": "ing-yeast", "quantity_per_portion": 0.002},
            {"menu_id": "menu-burnt-cheesecake", "ingredient_id": "ing-cream-cheese", "quantity_per_portion": 0.068},
            {"menu_id": "menu-burnt-cheesecake", "ingredient_id": "ing-heavy-cream", "quantity_per_portion": 0.045},
            {"menu_id": "menu-burnt-cheesecake", "ingredient_id": "ing-eggs", "quantity_per_portion": 0.035},
            {"menu_id": "menu-burnt-cheesecake", "ingredient_id": "ing-sugar", "quantity_per_portion": 0.025},
            {"menu_id": "menu-burnt-cheesecake", "ingredient_id": "ing-flour", "quantity_per_portion": 0.006},
            {"menu_id": "menu-brioche-loaf", "ingredient_id": "ing-flour", "quantity_per_portion": 0.160},
            {"menu_id": "menu-brioche-loaf", "ingredient_id": "ing-butter", "quantity_per_portion": 0.042},
            {"menu_id": "menu-brioche-loaf", "ingredient_id": "ing-eggs", "quantity_per_portion": 0.045},
            {"menu_id": "menu-brioche-loaf", "ingredient_id": "ing-sugar", "quantity_per_portion": 0.020},
            {"menu_id": "menu-brioche-loaf", "ingredient_id": "ing-yeast", "quantity_per_portion": 0.004},
            {"menu_id": "menu-choco-bomboloni", "ingredient_id": "ing-flour", "quantity_per_portion": 0.055},
            {"menu_id": "menu-choco-bomboloni", "ingredient_id": "ing-butter", "quantity_per_portion": 0.015},
            {"menu_id": "menu-choco-bomboloni", "ingredient_id": "ing-eggs", "quantity_per_portion": 0.020},
            {"menu_id": "menu-choco-bomboloni", "ingredient_id": "ing-heavy-cream", "quantity_per_portion": 0.025},
            {"menu_id": "menu-choco-bomboloni", "ingredient_id": "ing-couverture", "quantity_per_portion": 0.018},
            {"menu_id": "menu-choco-bomboloni", "ingredient_id": "ing-sugar", "quantity_per_portion": 0.015},
            {"menu_id": "menu-choco-bomboloni", "ingredient_id": "ing-yeast", "quantity_per_portion": 0.002},
        ],
    ),
}


def _classify_inventory_risk_label(
    days_of_supply: float,
    shelf_life_days: int,
    demand_velocity_ratio: float,
    stock_to_safety_ratio: float,
) -> str:
    """Memberi label risiko stok untuk data latih Model 2 (4 kelas kondisi bahan)."""
    shelf_pressure = days_of_supply / max(shelf_life_days, 1)

    if stock_to_safety_ratio < 1.15 or days_of_supply < 1.05:
        return "CRITICAL_STOCKOUT"
    if (shelf_pressure >= 0.68 and days_of_supply > 2.2) or (
        days_of_supply > 4.2 and demand_velocity_ratio < 0.96 and shelf_life_days <= 21
    ):
        return "SPOILAGE_DANGER"
    if days_of_supply >= 2.6:
        return "OVERSTOCK_HOLD"
    return "HEALTHY_RESTOCK"


def _build_environment_calendar(n_days: int, start_date: date, rng: np.random.Generator) -> pd.DataFrame:
    """Membuat tabel kondisi kalender, cuaca hujan/suhu, dan promo harian."""
    day_multipliers = {0: 0.86, 1: 0.91, 2: 0.96, 3: 1.04, 4: 1.24, 5: 1.38, 6: 1.34}
    env_rows = []
    for offset in range(n_days):
        current_date = start_date + timedelta(days=offset)
        dow = current_date.weekday()
        is_weekend = int(dow >= 5)
        is_holiday = int((current_date.day in (1, 17) and current_date.month % 3 == 0) or rng.random() < 0.03)
        is_payday = int(current_date.day >= 25 or current_date.day <= 4)

        season_phase = np.sin(2 * np.pi * (offset / 365.0))
        rain_prob = 0.48 + 0.20 * season_phase
        rainfall_mm = float(np.round(rng.gamma(shape=2.0, scale=10.5), 1)) if rng.random() < rain_prob else 0.0
        rainfall_mm = min(rainfall_mm, 65.0)

        temperature_c = float(np.round(28.5 - 0.08 * rainfall_mm + rng.normal(0, 1.3), 1))
        promo_active = int(rng.random() < (0.20 if is_weekend else 0.12))

        env_rows.append(
            {
                "date": current_date.isoformat(),
                "day_of_week": dow,
                "dow_multiplier": day_multipliers[dow],
                "day_of_month": current_date.day,
                "month": current_date.month,
                "is_weekend": is_weekend,
                "is_holiday": is_holiday,
                "is_payday": is_payday,
                "rainfall_mm": rainfall_mm,
                "temperature_c": temperature_c,
                "promo_active": promo_active,
            }
        )
    return pd.DataFrame(env_rows)


def _simulate_sales_table(catalog: ProfileCatalog, env_df: pd.DataFrame, rng: np.random.Generator) -> pd.DataFrame:
    """Membuat tabel penjualan harian per menu (dipakai untuk Tahap Feature Engineering & Model 1)."""
    n_days = len(env_df)
    sales_records: List[dict] = []

    for menu in catalog.menus:
        prev_residual = 0.0
        for idx, env in env_df.iterrows():
            trend_growth = 1.0 + 0.08 * (idx / max(n_days, 1))
            weekend_mult = menu["weekend_lift"] if env["is_weekend"] else 1.0
            effective_day_mult = 0.5 * env["dow_multiplier"] + 0.5 * weekend_mult
            holiday_mult = 1.26 if env["is_holiday"] else 1.0
            payday_mult = 1.11 if env["is_payday"] else 1.0
            promo_mult = 1.22 if env["promo_active"] else 1.0

            rain_norm = min(env["rainfall_mm"] / 40.0, 1.2)
            weather_mult = 1.0 + (menu["rain_sensitivity"] * rain_norm)
            if menu["is_cold_drink"] and env["temperature_c"] > 30.5:
                weather_mult += 0.10

            expected = (
                menu["base_demand"]
                * trend_growth
                * effective_day_mult
                * holiday_mult
                * payday_mult
                * promo_mult
                * weather_mult
            )

            noise = 0.35 * prev_residual + rng.normal(0, max(2.0, expected * 0.085))
            prev_residual = noise
            portions_sold = int(max(4, round(expected + noise)))

            sales_records.append(
                {
                    "date": env["date"],
                    "menu_id": menu["id"],
                    "menu_name": menu["name"],
                    "menu_category": menu["category"],
                    "price": menu["price"],
                    "portions_sold": portions_sold,
                    "day_of_week": int(env["day_of_week"]),
                    "day_of_month": int(env["day_of_month"]),
                    "month": int(env["month"]),
                    "is_weekend": int(env["is_weekend"]),
                    "is_holiday": int(env["is_holiday"]),
                    "is_payday": int(env["is_payday"]),
                    "rainfall_mm": float(env["rainfall_mm"]),
                    "temperature_c": float(env["temperature_c"]),
                    "promo_active": int(env["promo_active"]),
                }
            )
    return pd.DataFrame(sales_records)


def _simulate_inventory_table(
    catalog: ProfileCatalog, sales_df: pd.DataFrame, rng: np.random.Generator
) -> pd.DataFrame:
    """Membuat tabel kondisi stok bahan harian + label kelas risiko (untuk Model 2)."""
    bom_df = pd.DataFrame(catalog.recipe_boms)
    merged_usage = sales_df.merge(bom_df, on="menu_id", how="inner")
    merged_usage["theoretical_qty"] = merged_usage["portions_sold"] * merged_usage["quantity_per_portion"]

    daily_ing_usage = (
        merged_usage.groupby(["date", "ingredient_id"], as_index=False)["theoretical_qty"]
        .sum()
        .sort_values(["ingredient_id", "date"])
    )

    menu_dep_counts = bom_df.groupby("ingredient_id")["menu_id"].nunique().to_dict()
    ing_lookup = {ing["id"]: ing for ing in catalog.ingredients}

    inventory_records: List[dict] = []
    for ing_id, ing_group in daily_ing_usage.groupby("ingredient_id"):
        ing = ing_lookup[ing_id]
        ing_group = ing_group.sort_values("date").reset_index(drop=True)
        ing_group["rolling_7d_use"] = ing_group["theoretical_qty"].rolling(7, min_periods=1).mean()
        ing_group["next_3d_avg"] = (
            ing_group["theoretical_qty"].shift(-1).rolling(3, min_periods=1).mean().fillna(ing_group["rolling_7d_use"])
        )

        sim_stock = float(ing["safety_stock"] * 2.5)
        for _, row in ing_group.iterrows():
            theoretical_use = float(row["theoretical_qty"])
            rolling_use = float(max(row["rolling_7d_use"], 0.1))

            is_shrinkage_anomaly = rng.random() < 0.06
            variance_pct = float(-rng.uniform(0.10, 0.24)) if is_shrinkage_anomaly else float(rng.normal(0.0, 0.025))
            actual_consumed = max(0.05, theoretical_use * (1.0 - variance_pct))
            opening_stock = sim_stock

            restock_qty = 0.0
            if opening_stock < ing["safety_stock"] * 1.4 or rng.random() < 0.28:
                human_bias = rng.choice([0.65, 1.0, 1.0, 1.25, 2.4], p=[0.15, 0.40, 0.20, 0.15, 0.10])
                restock_qty = round(max(0.0, rolling_use * 1.6 * human_bias), 2)

            expected_closing = max(0.0, opening_stock + restock_qty - theoretical_use)
            actual_closing = max(0.0, round(opening_stock + restock_qty - actual_consumed, 2))
            sim_stock = actual_closing

            days_of_supply = float(actual_closing / max(rolling_use, 0.05))
            shelf_life_days = int(ing["shelf_life_days"])
            shelf_life_pressure = float(days_of_supply / max(shelf_life_days, 1))
            demand_velocity_ratio = float(row["next_3d_avg"] / max(rolling_use, 0.05))
            stock_to_safety_ratio = float(actual_closing / max(ing["safety_stock"], 0.1))

            risk_class = _classify_inventory_risk_label(
                days_of_supply=days_of_supply,
                shelf_life_days=shelf_life_days,
                demand_velocity_ratio=demand_velocity_ratio,
                stock_to_safety_ratio=stock_to_safety_ratio,
            )

            inventory_records.append(
                {
                    "date": row["date"],
                    "ingredient_id": ing_id,
                    "ingredient_name": ing["name"],
                    "unit": ing["unit"],
                    "cost_per_unit": float(ing["cost_per_unit"]),
                    "shelf_life_days": shelf_life_days,
                    "lead_time_days": int(ing["lead_time_days"]),
                    "safety_stock": float(ing["safety_stock"]),
                    "opening_stock": round(opening_stock, 2),
                    "restock_qty": round(restock_qty, 2),
                    "theoretical_usage": round(theoretical_use, 2),
                    "expected_closing_stock": round(expected_closing, 2),
                    "actual_closing_stock": round(actual_closing, 2),
                    "variance_qty": round(actual_closing - expected_closing, 2),
                    "variance_pct": round(variance_pct * 100.0, 2),
                    "rolling_7d_use": round(rolling_use, 3),
                    "days_of_supply": round(days_of_supply, 3),
                    "shelf_life_pressure": round(shelf_life_pressure, 4),
                    "demand_velocity_ratio": round(demand_velocity_ratio, 3),
                    "stock_to_safety_ratio": round(stock_to_safety_ratio, 3),
                    "menu_dependency_count": int(menu_dep_counts.get(ing_id, 1)),
                    "is_shrinkage_anomaly": int(is_shrinkage_anomaly),
                    "risk_class": risk_class,
                }
            )
    return pd.DataFrame(inventory_records)


def generate_synthetic_dataset(
    profile_id: str = "coffee_bar",
    n_days: int = 365,
    seed: int = 42,
    end_date: date | None = None,
) -> Tuple[pd.DataFrame, pd.DataFrame, ProfileCatalog]:
    """Menghasilkan dataset historis 365 hari (`sales_df`, `inventory_df`, `catalog`)."""
    if profile_id not in BUSINESS_PROFILES:
        raise ValueError(f"Profil '{profile_id}' tidak dikenal. Pilih dari: {list(BUSINESS_PROFILES)}")

    catalog = BUSINESS_PROFILES[profile_id]
    rng = np.random.default_rng(seed)

    anchor_end = end_date or date.today()
    start_date = anchor_end - timedelta(days=n_days - 1)

    env_df = _build_environment_calendar(n_days=n_days, start_date=start_date, rng=rng)
    sales_df = _simulate_sales_table(catalog=catalog, env_df=env_df, rng=rng)
    inventory_df = _simulate_inventory_table(catalog=catalog, sales_df=sales_df, rng=rng)
    return sales_df, inventory_df, catalog


def muat_data_dummy(
    profile_id: str = "artisan_bakery",
    n_days: int = 365,
    seed: int = 42,
) -> Tuple[pd.DataFrame, pd.DataFrame, ProfileCatalog]:
    """Nama alias ramah Bahasa Indonesia untuk memuat data awal usaha."""
    return generate_synthetic_dataset(profile_id=profile_id, n_days=n_days, seed=seed)
