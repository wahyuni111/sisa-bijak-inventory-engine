"""
Synthetic Culinary Data Simulator for SISA-BIJAK.

Generates realistic multi-day POS sales, weather/calendar context, recipe BOMs,
stock opname records, and labeled inventory risk snapshots so the Data Science
pipeline can train and evaluate authentically even before onboarding a physical partner.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd


@dataclass(frozen=True)
class ProfileCatalog:
    """Definition of a culinary UMKM business profile."""

    profile_id: str
    store_name: str
    location: str
    ingredients: List[dict]
    menus: List[dict]
    recipe_boms: List[dict]


BUSINESS_PROFILES: Dict[str, ProfileCatalog] = {
    "ayam_geprek": ProfileCatalog(
        profile_id="ayam_geprek",
        store_name="Simulasi UMKM: Warung Ayam Geprek Nusantara",
        location="Cluster Kampus & Pemukiman Padat (Kota Madya)",
        ingredients=[
            {
                "id": "ing-ayam",
                "name": "Daging Ayam Karkas Segar",
                "unit": "kg",
                "cost_per_unit": 34000.0,
                "shelf_life_days": 2,
                "lead_time_days": 1,
                "initial_stock": 5.5,
                "safety_stock": 3.0,
                "category": "protein",
            },
            {
                "id": "ing-keju",
                "name": "Keju Mozarella Block Melt",
                "unit": "kg",
                "cost_per_unit": 105000.0,
                "shelf_life_days": 14,
                "lead_time_days": 2,
                "initial_stock": 6.4,
                "safety_stock": 1.0,
                "category": "dairy",
            },
            {
                "id": "ing-cabai",
                "name": "Cabai Rawit Merah Segar",
                "unit": "kg",
                "cost_per_unit": 58000.0,
                "shelf_life_days": 3,
                "lead_time_days": 1,
                "initial_stock": 1.1,
                "safety_stock": 1.0,
                "category": "perishable",
            },
            {
                "id": "ing-minyak",
                "name": "Minyak Goreng Kelapa Sawit",
                "unit": "liter",
                "cost_per_unit": 17500.0,
                "shelf_life_days": 90,
                "lead_time_days": 2,
                "initial_stock": 7.5,
                "safety_stock": 4.0,
                "category": "condiment",
            },
            {
                "id": "ing-beras",
                "name": "Beras Pulen Premium",
                "unit": "kg",
                "cost_per_unit": 15500.0,
                "shelf_life_days": 60,
                "lead_time_days": 2,
                "initial_stock": 12.0,
                "safety_stock": 8.0,
                "category": "dry",
            },
            {
                "id": "ing-bawang",
                "name": "Bawang Putih Kating Kupas",
                "unit": "kg",
                "cost_per_unit": 42000.0,
                "shelf_life_days": 14,
                "lead_time_days": 1,
                "initial_stock": 1.3,
                "safety_stock": 0.9,
                "category": "condiment",
            },
            {
                "id": "ing-tepung",
                "name": "Tepung Bumbu Crispy",
                "unit": "kg",
                "cost_per_unit": 16000.0,
                "shelf_life_days": 90,
                "lead_time_days": 2,
                "initial_stock": 5.2,
                "safety_stock": 3.5,
                "category": "dry",
            },
            {
                "id": "ing-gulateh",
                "name": "Gula Pasir & Racikan Teh",
                "unit": "kg",
                "cost_per_unit": 18000.0,
                "shelf_life_days": 90,
                "lead_time_days": 3,
                "initial_stock": 9.8,
                "safety_stock": 2.0,
                "category": "dry",
            },
        ],
        menus=[
            {
                "id": "menu-geprek-ori",
                "name": "Paket Geprek Original",
                "category": "Makanan Utama",
                "price": 16000.0,
                "base_demand": 68.0,
                "rain_sensitivity": 0.14,
                "weekend_lift": 1.32,
                "is_cold_drink": False,
            },
            {
                "id": "menu-geprek-keju",
                "name": "Paket Geprek Keju Mozarella",
                "category": "Makanan Utama",
                "price": 22000.0,
                "base_demand": 26.0,
                "rain_sensitivity": 0.10,
                "weekend_lift": 1.45,
                "is_cold_drink": False,
            },
            {
                "id": "menu-bakar-madu",
                "name": "Paket Ayam Bakar Madu",
                "category": "Makanan Utama",
                "price": 20000.0,
                "base_demand": 34.0,
                "rain_sensitivity": 0.08,
                "weekend_lift": 1.38,
                "is_cold_drink": False,
            },
            {
                "id": "menu-kulit-crispy",
                "name": "Kulit Ayam Crispy",
                "category": "Camilan",
                "price": 12000.0,
                "base_demand": 28.0,
                "rain_sensitivity": 0.12,
                "weekend_lift": 1.40,
                "is_cold_drink": False,
            },
            {
                "id": "menu-esteh-jumbo",
                "name": "Es Teh Manis Jumbo",
                "category": "Minuman",
                "price": 5000.0,
                "base_demand": 108.0,
                "rain_sensitivity": -0.22,
                "weekend_lift": 1.25,
                "is_cold_drink": True,
            },
        ],
        recipe_boms=[
            {"menu_id": "menu-geprek-ori", "ingredient_id": "ing-ayam", "quantity_per_portion": 0.180},
            {"menu_id": "menu-geprek-ori", "ingredient_id": "ing-beras", "quantity_per_portion": 0.120},
            {"menu_id": "menu-geprek-ori", "ingredient_id": "ing-minyak", "quantity_per_portion": 0.030},
            {"menu_id": "menu-geprek-ori", "ingredient_id": "ing-cabai", "quantity_per_portion": 0.015},
            {"menu_id": "menu-geprek-ori", "ingredient_id": "ing-bawang", "quantity_per_portion": 0.008},
            {"menu_id": "menu-geprek-ori", "ingredient_id": "ing-tepung", "quantity_per_portion": 0.040},
            {"menu_id": "menu-geprek-keju", "ingredient_id": "ing-ayam", "quantity_per_portion": 0.180},
            {"menu_id": "menu-geprek-keju", "ingredient_id": "ing-beras", "quantity_per_portion": 0.120},
            {"menu_id": "menu-geprek-keju", "ingredient_id": "ing-minyak", "quantity_per_portion": 0.030},
            {"menu_id": "menu-geprek-keju", "ingredient_id": "ing-cabai", "quantity_per_portion": 0.015},
            {"menu_id": "menu-geprek-keju", "ingredient_id": "ing-keju", "quantity_per_portion": 0.045},
            {"menu_id": "menu-geprek-keju", "ingredient_id": "ing-tepung", "quantity_per_portion": 0.040},
            {"menu_id": "menu-bakar-madu", "ingredient_id": "ing-ayam", "quantity_per_portion": 0.180},
            {"menu_id": "menu-bakar-madu", "ingredient_id": "ing-beras", "quantity_per_portion": 0.120},
            {"menu_id": "menu-bakar-madu", "ingredient_id": "ing-minyak", "quantity_per_portion": 0.015},
            {"menu_id": "menu-bakar-madu", "ingredient_id": "ing-bawang", "quantity_per_portion": 0.010},
            {"menu_id": "menu-kulit-crispy", "ingredient_id": "ing-minyak", "quantity_per_portion": 0.025},
            {"menu_id": "menu-kulit-crispy", "ingredient_id": "ing-tepung", "quantity_per_portion": 0.050},
            {"menu_id": "menu-esteh-jumbo", "ingredient_id": "ing-gulateh", "quantity_per_portion": 0.035},
        ],
    ),
    "kopi_pastry": ProfileCatalog(
        profile_id="kopi_pastry",
        store_name="Simulasi UMKM: Kedai Kopi & Artisan Pastry",
        location="Kawasan Komersial & Perkantoran",
        ingredients=[
            {
                "id": "ing-susu",
                "name": "Susu Fresh Milk Pasteurisasi",
                "unit": "liter",
                "cost_per_unit": 21000.0,
                "shelf_life_days": 4,
                "lead_time_days": 1,
                "initial_stock": 8.0,
                "safety_stock": 4.0,
                "category": "dairy",
            },
            {
                "id": "ing-kopi",
                "name": "Biji Kopi Espresso Blend",
                "unit": "kg",
                "cost_per_unit": 165000.0,
                "shelf_life_days": 45,
                "lead_time_days": 2,
                "initial_stock": 5.5,
                "safety_stock": 1.5,
                "category": "dry",
            },
            {
                "id": "ing-aren",
                "name": "Sirup Gula Aren Organik",
                "unit": "liter",
                "cost_per_unit": 38000.0,
                "shelf_life_days": 30,
                "lead_time_days": 2,
                "initial_stock": 4.2,
                "safety_stock": 1.5,
                "category": "condiment",
            },
            {
                "id": "ing-dough",
                "name": "Croissant Butter Dough Frozen",
                "unit": "pcs",
                "cost_per_unit": 8500.0,
                "shelf_life_days": 5,
                "lead_time_days": 1,
                "initial_stock": 110.0,
                "safety_stock": 25.0,
                "category": "perishable",
            },
            {
                "id": "ing-roti",
                "name": "Roti Brioche Loaf",
                "unit": "pcs",
                "cost_per_unit": 14000.0,
                "shelf_life_days": 3,
                "lead_time_days": 1,
                "initial_stock": 8.0,
                "safety_stock": 6.0,
                "category": "perishable",
            },
        ],
        menus=[
            {
                "id": "menu-kopi-aren",
                "name": "Es Kopi Susu Gula Aren",
                "category": "Minuman Kopi",
                "price": 18000.0,
                "base_demand": 85.0,
                "rain_sensitivity": -0.15,
                "weekend_lift": 1.28,
                "is_cold_drink": True,
            },
            {
                "id": "menu-hot-latte",
                "name": "Hot Caffe Latte",
                "category": "Minuman Kopi",
                "price": 22000.0,
                "base_demand": 40.0,
                "rain_sensitivity": 0.22,
                "weekend_lift": 1.30,
                "is_cold_drink": False,
            },
            {
                "id": "menu-croissant",
                "name": "Classic Butter Croissant",
                "category": "Pastry",
                "price": 20000.0,
                "base_demand": 35.0,
                "rain_sensitivity": 0.14,
                "weekend_lift": 1.42,
                "is_cold_drink": False,
            },
            {
                "id": "menu-toast",
                "name": "Brioche Toast Panggang",
                "category": "Pastry",
                "price": 24000.0,
                "base_demand": 24.0,
                "rain_sensitivity": 0.18,
                "weekend_lift": 1.35,
                "is_cold_drink": False,
            },
        ],
        recipe_boms=[
            {"menu_id": "menu-kopi-aren", "ingredient_id": "ing-susu", "quantity_per_portion": 0.150},
            {"menu_id": "menu-kopi-aren", "ingredient_id": "ing-kopi", "quantity_per_portion": 0.018},
            {"menu_id": "menu-kopi-aren", "ingredient_id": "ing-aren", "quantity_per_portion": 0.025},
            {"menu_id": "menu-hot-latte", "ingredient_id": "ing-susu", "quantity_per_portion": 0.180},
            {"menu_id": "menu-hot-latte", "ingredient_id": "ing-kopi", "quantity_per_portion": 0.018},
            {"menu_id": "menu-croissant", "ingredient_id": "ing-dough", "quantity_per_portion": 1.0},
            {"menu_id": "menu-toast", "ingredient_id": "ing-roti", "quantity_per_portion": 0.5},
        ],
    ),
    "warteg_modern": ProfileCatalog(
        profile_id="warteg_modern",
        store_name="Simulasi UMKM: Dapur Katering & Nasi Kotak",
        location="Area Perkantoran & Industri",
        ingredients=[
            {
                "id": "ing-sapi",
                "name": "Daging Sapi Has Dalam",
                "unit": "kg",
                "cost_per_unit": 128000.0,
                "shelf_life_days": 3,
                "lead_time_days": 1,
                "initial_stock": 4.0,
                "safety_stock": 2.5,
                "category": "protein",
            },
            {
                "id": "ing-ayam-k",
                "name": "Daging Ayam Potong",
                "unit": "kg",
                "cost_per_unit": 35000.0,
                "shelf_life_days": 2,
                "lead_time_days": 1,
                "initial_stock": 6.0,
                "safety_stock": 3.5,
                "category": "protein",
            },
            {
                "id": "ing-telur",
                "name": "Telur Ayam Ras",
                "unit": "kg",
                "cost_per_unit": 28000.0,
                "shelf_life_days": 14,
                "lead_time_days": 1,
                "initial_stock": 14.5,
                "safety_stock": 4.0,
                "category": "protein",
            },
            {
                "id": "ing-beras-w",
                "name": "Beras Ramos Setra",
                "unit": "kg",
                "cost_per_unit": 15000.0,
                "shelf_life_days": 60,
                "lead_time_days": 2,
                "initial_stock": 18.0,
                "safety_stock": 10.0,
                "category": "dry",
            },
            {
                "id": "ing-santan",
                "name": "Santan Kelapa Kental",
                "unit": "liter",
                "cost_per_unit": 24000.0,
                "shelf_life_days": 2,
                "lead_time_days": 1,
                "initial_stock": 8.5,
                "safety_stock": 2.0,
                "category": "perishable",
            },
        ],
        menus=[
            {
                "id": "menu-rendang",
                "name": "Paket Nasi Rendang Sapi",
                "category": "Makanan Utama",
                "price": 28000.0,
                "base_demand": 42.0,
                "rain_sensitivity": 0.12,
                "weekend_lift": 0.85,  # Kantor sepi saat weekend
                "is_cold_drink": False,
            },
            {
                "id": "menu-ayam-kremes",
                "name": "Paket Nasi Ayam Kremes",
                "category": "Makanan Utama",
                "price": 21000.0,
                "base_demand": 65.0,
                "rain_sensitivity": 0.10,
                "weekend_lift": 0.90,
                "is_cold_drink": False,
            },
            {
                "id": "menu-telur-balado",
                "name": "Paket Nasi Telur Balado",
                "category": "Makanan Hemat",
                "price": 14000.0,
                "base_demand": 58.0,
                "rain_sensitivity": 0.08,
                "weekend_lift": 0.88,
                "is_cold_drink": False,
            },
        ],
        recipe_boms=[
            {"menu_id": "menu-rendang", "ingredient_id": "ing-sapi", "quantity_per_portion": 0.140},
            {"menu_id": "menu-rendang", "ingredient_id": "ing-beras-w", "quantity_per_portion": 0.130},
            {"menu_id": "menu-rendang", "ingredient_id": "ing-santan", "quantity_per_portion": 0.045},
            {"menu_id": "menu-ayam-kremes", "ingredient_id": "ing-ayam-k", "quantity_per_portion": 0.175},
            {"menu_id": "menu-ayam-kremes", "ingredient_id": "ing-beras-w", "quantity_per_portion": 0.130},
            {"menu_id": "menu-telur-balado", "ingredient_id": "ing-telur", "quantity_per_portion": 0.065},
            {"menu_id": "menu-telur-balado", "ingredient_id": "ing-beras-w", "quantity_per_portion": 0.130},
        ],
    ),
}


def _classify_inventory_risk_label(
    days_of_supply: float,
    shelf_life_days: int,
    demand_velocity_ratio: float,
    stock_to_safety_ratio: float,
) -> str:
    """
    Domain-grounded labeling function for historical training snapshots.
    Produces 4 mutually exclusive risk classes:
    - CRITICAL_STOCKOUT
    - SPOILAGE_DANGER
    - OVERSTOCK_HOLD
    - HEALTHY_RESTOCK
    """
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


def generate_synthetic_dataset(
    profile_id: str = "ayam_geprek",
    n_days: int = 365,
    seed: int = 42,
    end_date: date | None = None,
) -> Tuple[pd.DataFrame, pd.DataFrame, ProfileCatalog]:
    """
    Generate realistic historical datasets for:
    1) Daily Menu Sales (POS + Weather + Calendar context)
    2) Daily Inventory Snapshots & Stock Opnames (for Risk Classification & Audit)
    """
    if profile_id not in BUSINESS_PROFILES:
        raise ValueError(f"Unknown profile_id '{profile_id}'. Choose from: {list(BUSINESS_PROFILES)}")

    catalog = BUSINESS_PROFILES[profile_id]
    rng = np.random.default_rng(seed)

    anchor_end = end_date or date.today()
    start_date = anchor_end - timedelta(days=n_days - 1)

    day_multipliers = {
        0: 0.86,  # Monday
        1: 0.91,  # Tuesday
        2: 0.96,  # Wednesday
        3: 1.04,  # Thursday
        4: 1.24,  # Friday
        5: 1.38,  # Saturday
        6: 1.34,  # Sunday
    }

    # Pre-generate daily environment context
    env_rows = []
    for offset in range(n_days):
        current_date = start_date + timedelta(days=offset)
        dow = current_date.weekday()  # 0=Mon, 6=Sun
        is_weekend = int(dow >= 5)
        # Simulated national holidays (~4% of days)
        is_holiday = int((current_date.day in (1, 17) and current_date.month % 3 == 0) or rng.random() < 0.03)
        is_payday = int(current_date.day >= 25 or current_date.day <= 4)

        # Seasonal monsoon curve across year
        season_phase = np.sin(2 * np.pi * (offset / 365.0))
        rain_prob = 0.48 + 0.20 * season_phase
        if rng.random() < rain_prob:
            rainfall_mm = float(np.round(rng.gamma(shape=2.0, scale=10.5), 1))
        else:
            rainfall_mm = 0.0
        rainfall_mm = min(rainfall_mm, 65.0)

        temperature_c = float(np.round(28.5 - 0.08 * rainfall_mm + rng.normal(0, 1.3), 1))
        promo_active = int(rng.random() < (0.20 if is_weekend else 0.12))

        env_rows.append(
            {
                "date": current_date.isoformat(),
                "day_of_week": dow,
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

    env_df = pd.DataFrame(env_rows)

    # 1. Generate Daily Menu Sales with temporal autocorrelation + non-linear effects
    sales_records: List[dict] = []
    for menu in catalog.menus:
        prev_residual = 0.0
        for idx, env in env_df.iterrows():
            trend_growth = 1.0 + 0.08 * (idx / max(n_days, 1))
            dow_mult = day_multipliers[env["day_of_week"]]
            weekend_mult = menu["weekend_lift"] if env["is_weekend"] else 1.0
            # Blends weekend factor cleanly without double explosion
            effective_day_mult = 0.5 * dow_mult + 0.5 * weekend_mult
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

            # Autoregressive noise (lag persistence)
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

    sales_df = pd.DataFrame(sales_records)

    # 2. Generate Daily Inventory & Stock Risk Snapshots (for Classification + Audit)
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

        # Simulate realistic inventory stock cycles (normal restocks, understocks, and occasional overbuying)
        sim_stock = float(ing["safety_stock"] * 2.5)
        for idx, row in ing_group.iterrows():
            theoretical_use = float(row["theoretical_qty"])
            rolling_use = float(max(row["rolling_7d_use"], 0.1))

            # Occasional kitchen shrinkage or over-portioning (-3% to -14% on ~7% of days)
            is_shrinkage_anomaly = rng.random() < 0.06
            if is_shrinkage_anomaly:
                variance_pct = float(-rng.uniform(0.10, 0.24))
            else:
                variance_pct = float(rng.normal(0.0, 0.025))

            actual_consumed = max(0.05, theoretical_use * (1.0 - variance_pct))
            opening_stock = sim_stock

            # Restock decision in historical log (includes imperfect human overbuying & late buying)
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

    inventory_df = pd.DataFrame(inventory_records)
    return sales_df, inventory_df, catalog
