"""
==========================================================================
FLOW UTAMA MACHINE LEARNING SISA-BIJAK (TAHAP 1 -> TAHAP 5 -> ARTIFACTS)
==========================================================================
File ini merangkai seluruh tahapan ML secara berurutan agar mudah diikuti:
    Tahap 1 -> Muat data penjualan & stok (`tahap_1_data`)
    Tahap 2 -> Cek kualitas data / EDA ringkas (`tahap_2_eda`)
    Tahap 3 -> Siapkan fitur input & target (`tahap_4_feature_engineering`)
    Tahap 4 -> Bagi data kronologis untuk estimasi error (`tahap_3_preprocessing`)
    Tahap 5 -> Latih Model Utama & Model Pendukung (`tahap_5_models`)
    Simpan  -> Tulis model `.joblib` siap pakai oleh Backend Web ke `artifacts/`

Catatan:
    Perhitungan lengkap metrik evaluasi (MAE, RMSE, R2, Accuracy, Macro F1,
    Confusion Matrix, & grafik perbandingan model baseline) disajikan terpisah
    dan interaktif per cell di folder `ml_engine/notebooks/*.ipynb`.
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional

import joblib
import pandas as pd

from ml_engine.tahap_1_data.simulator_data import generate_synthetic_dataset
from ml_engine.tahap_2_eda.eksplorasi_data import cek_kualitas_data
from ml_engine.tahap_3_preprocessing.pemrosesan_data import bagi_data_latih_dan_uji_kronologis
from ml_engine.tahap_4_feature_engineering.rekayasa_fitur import (
    build_demand_features,
    build_risk_features,
)
from ml_engine.tahap_5_models.bundel_prediksi import BundelDemandForecaster
from ml_engine.tahap_5_models.model_pendukung_quantile import ModelPendukungQuantileP90
from ml_engine.tahap_5_models.model_utama_random_forest import ModelUtamaRandomForest
from ml_engine.tahap_5_models.model_utama_xgboost import ModelUtamaXGBoost

IS_VERCEL = bool(os.environ.get("VERCEL"))
ARTIFACTS_DIR = (
    Path("/tmp/sisa_bijak/artifacts")
    if IS_VERCEL
    else Path(__file__).resolve().parent / "artifacts"
)


def _hitung_error_standar_per_menu(X_reg: pd.DataFrame, y_reg: pd.Series, meta_reg: pd.DataFrame) -> Dict[str, float]:
    """Menghitung sebaran error per menu pada 20% data uji terakhir untuk kebutuhan buffer dapur."""
    split = bagi_data_latih_dan_uji_kronologis(X_reg, y_reg, meta_reg, rasio_train=0.80)
    model_uji = ModelUtamaXGBoost().latih(split["X_train"], split["y_train"])

    meta_test = split["meta_test"].copy()
    meta_test["prediksi"] = model_uji.prediksi(split["X_test"])
    meta_test["selisih"] = meta_test["portions_sold"] - meta_test["prediksi"]

    menu_error_std: Dict[str, float] = {}
    for menu_id, grp in meta_test.groupby("menu_id"):
        menu_error_std[str(menu_id)] = round(float(max(1.5, grp["selisih"].std(ddof=1))), 3)
    return menu_error_std


def train_and_save_artifacts(
    profile_id: str = "coffee_bar",
    n_days: int = 365,
    seed: int = 42,
    custom_sales_df: Optional[pd.DataFrame] = None,
    custom_inventory_df: Optional[pd.DataFrame] = None,
) -> Dict[str, Any]:
    """Menjalankan flow lengkap Tahap 1 -> Tahap 5 dan menyimpan model produksi (.joblib)."""
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    # [TAHAP 1] Muat / Bangkitkan Data Historis 365 Hari
    sales_df, inventory_df, catalog = generate_synthetic_dataset(
        profile_id=profile_id,
        n_days=n_days,
        seed=seed,
    )
    if custom_sales_df is not None and not custom_sales_df.empty:
        sales_df = custom_sales_df.copy()
    if custom_inventory_df is not None and not custom_inventory_df.empty:
        inventory_df = custom_inventory_df.copy()

    # [TAHAP 2] EDA Singkat — Pastikan data bersih
    _ = cek_kualitas_data(sales_df, inventory_df)

    # [TAHAP 3 & 4] Feature Engineering — Bentuk matriks (X, y) siap latih
    X_reg, y_reg, meta_reg = build_demand_features(sales_df)
    X_cls, y_cls, _ = build_risk_features(inventory_df)

    # Hitung error standar per menu (dari split 80/20) lalu latih final di 100% data
    menu_error_std = _hitung_error_standar_per_menu(X_reg, y_reg, meta_reg)

    # [TAHAP 5] Latih Model Utama & Model Pendukung di seluruh data historis
    model_xgb = ModelUtamaXGBoost().latih(X_reg, y_reg)
    model_p90 = ModelPendukungQuantileP90().latih(X_reg, y_reg)
    bundel_forecaster = BundelDemandForecaster(
        model_utama=model_xgb,
        model_p90=model_p90,
        menu_error_std=menu_error_std,
    )

    model_rf = ModelUtamaRandomForest().latih(X_cls, y_cls)

    # Simpan data & model ke folder `artifacts/`
    sales_df.to_csv(ARTIFACTS_DIR / "sales_history.csv", index=False)
    inventory_df.to_csv(ARTIFACTS_DIR / "inventory_history.csv", index=False)
    joblib.dump(bundel_forecaster, ARTIFACTS_DIR / "demand_forecaster.joblib")
    joblib.dump(model_rf, ARTIFACTS_DIR / "risk_classifier.joblib")

    ringkasan = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "profile_id": profile_id,
        "store_name": catalog.store_name,
        "dataset_stats": {
            "days": int(sales_df["date"].nunique()),
            "sales_records": int(len(sales_df)),
            "inventory_records": int(len(inventory_df)),
            "menus_count": int(sales_df["menu_id"].nunique()),
            "ingredients_count": int(inventory_df["ingredient_id"].nunique()),
        },
        "models_active": {
            "pilar_1_utama": "XGBoost Regressor (Prediksi Normal P50)",
            "pilar_1_pendukung": "Gradient Boosting Quantile Regressor (Batas Atas Ramai P90)",
            "pilar_2_utama": "Random Forest Classifier (4 Kelas Risiko Stok)",
        },
        "menu_error_std": menu_error_std,
        "evaluasi_detail_lokasi": "Lihat dan jalankan per cell di ml_engine/notebooks/*.ipynb",
    }

    with open(ARTIFACTS_DIR / "evaluation_metrics.json", "w", encoding="utf-8") as f:
        json.dump(ringkasan, f, indent=2)

    return ringkasan


def load_artifacts() -> Dict[str, Any]:
    """Memuat model terlatih (.joblib) & dataset untuk dipakai Backend FastAPI."""
    demand_path = ARTIFACTS_DIR / "demand_forecaster.joblib"
    risk_path = ARTIFACTS_DIR / "risk_classifier.joblib"
    metrics_path = ARTIFACTS_DIR / "evaluation_metrics.json"

    if not (demand_path.exists() and risk_path.exists() and metrics_path.exists()):
        train_and_save_artifacts()

    forecaster = joblib.load(demand_path)
    classifier = joblib.load(risk_path)
    with open(metrics_path, "r", encoding="utf-8") as f:
        metrics = json.load(f)

    sales_df = pd.read_csv(ARTIFACTS_DIR / "sales_history.csv")
    inventory_df = pd.read_csv(ARTIFACTS_DIR / "inventory_history.csv")

    return {
        "forecaster": forecaster,
        "classifier": classifier,
        "metrics": metrics,
        "sales_df": sales_df,
        "inventory_df": inventory_df,
    }
