"""
==========================================================================
TAHAP 4 — FEATURE ENGINEERING (MEMBUAT FITUR PINTAR UNTUK MODEL)
==========================================================================
Apa proses di file ini?
    Mengubah data catatan harian biasa (tanggal, porsi kemarin, sisa stok)
    menjadi ciri-ciri (fitur) yang bisa dipelajari oleh Model ML.

Apa hasil / outputnya?
    1) Untuk PILAR 1 (Prediksi Porsi / Regresi) via `build_demand_features(sales_df)`:
       - `X_reg`: 16 fitur (identitas menu + siklus waktu sin/cos + libur/cuaca/promo
                  + 5 fitur histori masa lalu dengan `shift(1)` agar tidak menyontek masa depan)
       - `y_reg`: target angka `portions_sold` (jumlah porsi laku per menu per hari)

    2) Untuk PILAR 2 (Klasifikasi Risiko Bahan) via `build_risk_features(inventory_df)`:
       - `X_cls`: 7 fitur kondisi stok (`days_of_supply`, `shelf_life_days`,
                  `shelf_life_pressure`, `demand_velocity_ratio`,
                  `stock_to_safety_ratio`, `log_unit_cost`, `menu_dependency_count`)
       - `y_cls`: target 4 kelas risiko (`CRITICAL_STOCKOUT`, `HEALTHY_RESTOCK`,
                  `OVERSTOCK_HOLD`, `SPOILAGE_DANGER`)
"""

from __future__ import annotations

from typing import Dict, List, Tuple

import numpy as np
import pandas as pd

# Daftar fitur angka untuk Model Prediksi Penjualan (Pilar 1)
DEMAND_NUMERIC_FEATURES: List[str] = [
    "dow_sin",
    "dow_cos",
    "month_sin",
    "month_cos",
    "is_weekend",
    "is_holiday",
    "is_payday",
    "rainfall_mm",
    "temperature_c",
    "promo_active",
    "sales_lag_1",
    "sales_lag_7",
    "rolling_mean_7d",
    "rolling_std_7d",
    "rolling_mean_30d",
]

DEMAND_CATEGORICAL_FEATURES: List[str] = ["menu_id"]

# Daftar fitur untuk Model Klasifikasi Risiko Bahan (Pilar 2)
RISK_FEATURES: List[str] = [
    "days_of_supply",
    "shelf_life_days",
    "shelf_life_pressure",
    "demand_velocity_ratio",
    "stock_to_safety_ratio",
    "log_unit_cost",
    "menu_dependency_count",
]

# 4 Kelas Risiko yang diprediksi oleh Random Forest
RISK_CLASSES: List[str] = [
    "CRITICAL_STOCKOUT",
    "HEALTHY_RESTOCK",
    "OVERSTOCK_HOLD",
    "SPOILAGE_DANGER",
]


def build_demand_features(sales_df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series, pd.DataFrame]:
    """
    Mengubah tabel penjualan mentah menjadi pasangan fitur & target untuk Model Regresi.
    Semua fitur lag memakai `shift(1)` (hanya melihat hari sebelum tanggal target).

    Output: (X_reg, y_reg, meta)
    """
    df = sales_df.copy()
    df["date_dt"] = pd.to_datetime(df["date"])
    df = df.sort_values(["menu_id", "date_dt"]).reset_index(drop=True)

    # 1. Fitur waktu siklikal (agar Minggu -> Senin tetap dianggap berdekatan)
    df["dow_sin"] = np.sin(2 * np.pi * df["day_of_week"] / 7.0)
    df["dow_cos"] = np.cos(2 * np.pi * df["day_of_week"] / 7.0)
    df["month_sin"] = np.sin(2 * np.pi * df["month"] / 12.0)
    df["month_cos"] = np.cos(2 * np.pi * df["month"] / 12.0)

    # 2. Fitur riwayat penjualan (shift(1) = строго memakai data masa lalu saja)
    grouped = df.groupby("menu_id")["portions_sold"]
    df["sales_lag_1"] = grouped.shift(1)
    df["sales_lag_7"] = grouped.shift(7)
    df["rolling_mean_7d"] = grouped.transform(lambda s: s.shift(1).rolling(7, min_periods=1).mean())
    df["rolling_std_7d"] = grouped.transform(lambda s: s.shift(1).rolling(7, min_periods=2).std()).fillna(0.0)
    df["rolling_mean_30d"] = grouped.transform(lambda s: s.shift(1).rolling(30, min_periods=1).mean())

    # Buang 7 hari awal per menu karena `sales_lag_7` belum tersedia
    clean_df = df.dropna(subset=["sales_lag_1", "sales_lag_7", "rolling_mean_7d", "rolling_mean_30d"]).copy()
    clean_df = clean_df.sort_values(["date_dt", "menu_id"]).reset_index(drop=True)

    feature_cols = DEMAND_CATEGORICAL_FEATURES + DEMAND_NUMERIC_FEATURES
    X = clean_df[feature_cols].copy()
    y = clean_df["portions_sold"].astype(float).copy()
    meta = clean_df[["date", "menu_id", "menu_name", "portions_sold"]].copy()
    return X, y, meta


def build_single_demand_feature_row(
    menu_id: str,
    target_date: str,
    rainfall_mm: float,
    temperature_c: float,
    is_holiday: bool,
    promo_active: bool,
    recent_sales: List[float],
) -> pd.DataFrame:
    """Membuat 1 baris fitur prediksi dengan format yang sama persis seperti data latih."""
    dt = pd.to_datetime(target_date)
    dow = int(dt.weekday())
    month = int(dt.month)
    is_weekend = int(dow >= 5)
    is_payday = int(dt.day >= 25 or dt.day <= 4)

    arr = np.asarray(recent_sales if len(recent_sales) > 0 else [30.0], dtype=float)
    lag_1 = float(arr[-1])
    lag_7 = float(arr[-7]) if len(arr) >= 7 else float(np.mean(arr))
    mean_7 = float(np.mean(arr[-7:]))
    std_7 = float(np.std(arr[-7:], ddof=1)) if len(arr[-7:]) >= 2 else 0.0
    mean_30 = float(np.mean(arr[-30:]))

    row = {
        "menu_id": menu_id,
        "dow_sin": float(np.sin(2 * np.pi * dow / 7.0)),
        "dow_cos": float(np.cos(2 * np.pi * dow / 7.0)),
        "month_sin": float(np.sin(2 * np.pi * month / 12.0)),
        "month_cos": float(np.cos(2 * np.pi * month / 12.0)),
        "is_weekend": is_weekend,
        "is_holiday": int(is_holiday),
        "is_payday": is_payday,
        "rainfall_mm": float(rainfall_mm),
        "temperature_c": float(temperature_c),
        "promo_active": int(promo_active),
        "sales_lag_1": lag_1,
        "sales_lag_7": lag_7,
        "rolling_mean_7d": mean_7,
        "rolling_std_7d": std_7,
        "rolling_mean_30d": mean_30,
    }
    return pd.DataFrame([row])[DEMAND_CATEGORICAL_FEATURES + DEMAND_NUMERIC_FEATURES]


def build_risk_features(inventory_df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series, pd.DataFrame]:
    """
    Mengubah tabel stok bahan harian menjadi pasangan fitur & target kelas risiko.

    Output: (X_cls, y_cls, meta)
    """
    df = inventory_df.copy()
    df["date_dt"] = pd.to_datetime(df["date"])
    df = df.sort_values(["date_dt", "ingredient_id"]).reset_index(drop=True)
    df["log_unit_cost"] = np.log1p(df["cost_per_unit"].astype(float))

    X = df[RISK_FEATURES].astype(float).copy()
    y = df["risk_class"].astype(str).copy()
    meta = df[["date", "ingredient_id", "ingredient_name", "risk_class"]].copy()
    return X, y, meta


def build_single_risk_feature_row(
    days_of_supply: float,
    shelf_life_days: int,
    demand_velocity_ratio: float,
    stock_to_safety_ratio: float,
    cost_per_unit: float,
    menu_dependency_count: int,
) -> pd.DataFrame:
    """Membuat 1 baris fitur kondisi stok untuk diprediksi langsung oleh Random Forest."""
    shelf_pressure = float(days_of_supply / max(shelf_life_days, 1))
    row = {
        "days_of_supply": float(days_of_supply),
        "shelf_life_days": float(shelf_life_days),
        "shelf_life_pressure": shelf_pressure,
        "demand_velocity_ratio": float(demand_velocity_ratio),
        "stock_to_safety_ratio": float(stock_to_safety_ratio),
        "log_unit_cost": float(np.log1p(cost_per_unit)),
        "menu_dependency_count": float(menu_dependency_count),
    }
    return pd.DataFrame([row])[RISK_FEATURES]


def ringkasan_output_fitur(sales_df: pd.DataFrame, inventory_df: pd.DataFrame) -> Dict[str, object]:
    """Menjelaskan secara singkat apa output yang dihasilkan oleh proses Feature Engineering."""
    X_reg, y_reg, _ = build_demand_features(sales_df)
    X_cls, y_cls, _ = build_risk_features(inventory_df)
    return {
        "pilar_1_regresi": {
            "baris": int(X_reg.shape[0]),
            "jumlah_fitur": int(X_reg.shape[1]),
            "daftar_fitur": list(X_reg.columns),
            "target": "portions_sold (angka porsi)",
            "contoh_nilai_target": [float(v) for v in y_reg.head(3).tolist()],
        },
        "pilar_2_klasifikasi": {
            "baris": int(X_cls.shape[0]),
            "jumlah_fitur": int(X_cls.shape[1]),
            "daftar_fitur": list(X_cls.columns),
            "target": "risk_class (4 kelas status bahan)",
            "kelas_unik": sorted(y_cls.unique().tolist()),
        },
    }
