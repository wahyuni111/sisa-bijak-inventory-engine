"""
==========================================================================
TAHAP 6 — LIHAT EVALUASI METRIK VIA TERMINAL (.PY)
==========================================================================
Jalankan file ini langsung di terminal untuk melihat seluruh angka evaluasi
metrik model ML SISA-BIJAK tanpa harus membuka Jupyter Notebook:

    python -m ml_engine.tahap_6_evaluasi_notebooks.lihat_evaluasi_metrik

Opsional pilih profil toko (`artisan_bakery` atau `coffee_bar`):
    python -m ml_engine.tahap_6_evaluasi_notebooks.lihat_evaluasi_metrik artisan_bakery
"""

from __future__ import annotations

import sys
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_absolute_percentage_error,
    precision_score,
    r2_score,
    recall_score,
    root_mean_squared_error,
)
from sklearn.model_selection import TimeSeriesSplit

from ml_engine.tahap_1_data.simulator_data import muat_data_dummy
from ml_engine.tahap_3_preprocessing.pemrosesan_data import (
    bagi_data_latih_dan_uji_kronologis,
    simulasi_noise_timbangan_opname,
)
from ml_engine.tahap_4_feature_engineering.rekayasa_fitur import (
    RISK_CLASSES,
    build_demand_features,
    build_risk_features,
)
from ml_engine.tahap_5_models.model_pembanding_baseline import (
    ModelBaselineLogistic,
    ModelBaselineRidge,
)
from ml_engine.tahap_5_models.model_pendukung_quantile import ModelPendukungQuantileP90
from ml_engine.tahap_5_models.model_utama_random_forest import ModelUtamaRandomForest
from ml_engine.tahap_5_models.model_utama_xgboost import ModelUtamaXGBoost


def _hitung_regresi(nama: str, y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    mae = mean_absolute_error(y_true, y_pred)
    rmse = root_mean_squared_error(y_true, y_pred)
    mape = mean_absolute_percentage_error(np.maximum(y_true, 1.0), y_pred) * 100.0
    wape = (np.sum(np.abs(y_true - y_pred)) / max(np.sum(y_true), 1.0)) * 100.0
    r2 = r2_score(y_true, y_pred)
    return {
        "Model": nama,
        "MAE": round(float(mae), 3),
        "RMSE": round(float(rmse), 3),
        "MAPE (%)": round(float(mape), 2),
        "WAPE (%)": round(float(wape), 2),
        "R2": round(float(r2), 4),
    }


def _hitung_klasifikasi(nama: str, y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    return {
        "Model": nama,
        "Accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "Macro F1": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "Weighted F1": round(float(f1_score(y_true, y_pred, average="weighted", zero_division=0)), 4),
        "Macro Precision": round(float(precision_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "Macro Recall": round(float(recall_score(y_true, y_pred, average="macro", zero_division=0)), 4),
    }


def tampilkan_semua_evaluasi(profile_id: str = "artisan_bakery") -> None:
    pd.set_option("display.max_columns", None)
    pd.set_option("display.width", 140)

    sales_df, inventory_df, catalog = muat_data_dummy(profile_id=profile_id, n_days=365, seed=42)
    print("=" * 72)
    print(f"LAPORAN EVALUASI METRIK ML SISA-BIJAK — {catalog.store_name}")
    print("=" * 72)

    # ------------------------------------------------------------------
    # 1. EVALUASI PILAR 1 — REGRESI (XGBoost + Quantile P90 vs Ridge)
    # ------------------------------------------------------------------
    X_reg, y_reg, meta_reg = build_demand_features(sales_df)
    split_reg = bagi_data_latih_dan_uji_kronologis(X_reg, y_reg, meta_reg, rasio_train=0.80)
    X_tr, y_tr = split_reg["X_train"], split_reg["y_train"]
    X_te, y_te = split_reg["X_test"], split_reg["y_test"]

    xgb = ModelUtamaXGBoost().latih(X_tr, y_tr)
    pred_xgb = xgb.prediksi(X_te)

    p90_model = ModelPendukungQuantileP90().latih(X_tr, y_tr)
    pred_p90 = p90_model.prediksi_batas_atas(X_te, prediksi_normal=pred_xgb)

    ridge = ModelBaselineRidge().latih(X_tr, y_tr)
    pred_ridge = ridge.prediksi(X_te)

    # 5-Fold TimeSeriesSplit pada data latih
    tscv = TimeSeriesSplit(n_splits=5)
    cv_maes = []
    for tr_idx, val_idx in tscv.split(X_tr):
        m_cv = ModelUtamaXGBoost(n_estimators=200).latih(X_tr.iloc[tr_idx], y_tr.iloc[tr_idx])
        p_cv = m_cv.prediksi(X_tr.iloc[val_idx])
        cv_maes.append(float(mean_absolute_error(y_tr.iloc[val_idx], p_cv)))

    print(f"\n[PILAR 1] DEMAND FORECASTING (Cutoff: {split_reg['cutoff_date']} | Latih: {len(X_tr)}, Uji: {len(X_te)})")
    print(f"-> 5-Fold TimeSeriesSplit MAE XGBoost : {np.mean(cv_maes):.3f} +/- {np.std(cv_maes):.3f} porsi")
    print(f"-> Cakupan Aman Quantile P90          : {np.mean(y_te.to_numpy() <= pred_p90) * 100:.1f}% hari uji terlindungi\n")
    print(
        pd.DataFrame(
            [
                _hitung_regresi("XGBoost Regressor (Model Utama)", y_te.to_numpy(), pred_xgb),
                _hitung_regresi("Ridge Regression (Baseline)", y_te.to_numpy(), pred_ridge),
            ]
        ).to_string(index=False)
    )

    # ------------------------------------------------------------------
    # 2. EVALUASI PILAR 2 — KLASIFIKASI (Random Forest vs Logistic Reg.)
    # ------------------------------------------------------------------
    X_cls, y_cls, meta_cls = build_risk_features(inventory_df)
    X_cls_noise = simulasi_noise_timbangan_opname(X_cls, skala_noise=0.045, seed=42)
    split_cls = bagi_data_latih_dan_uji_kronologis(X_cls_noise, y_cls, meta_cls, rasio_train=0.80)
    Xc_tr, yc_tr = split_cls["X_train"], split_cls["y_train"]
    Xc_te, yc_te = split_cls["X_test"], split_cls["y_test"]

    rf = ModelUtamaRandomForest().latih(Xc_tr, yc_tr)
    pred_rf = rf.prediksi_kelas(Xc_te)

    lr = ModelBaselineLogistic().latih(Xc_tr, yc_tr)
    pred_lr = lr.prediksi_kelas(Xc_te)

    print(f"\n[PILAR 2] KLASIFIKASI RISIKO STOK (Cutoff: {split_cls['cutoff_date']} | Latih: {len(Xc_tr)}, Uji: {len(Xc_te)})\n")
    print(
        pd.DataFrame(
            [
                _hitung_klasifikasi("Random Forest (Model Utama)", yc_te.to_numpy(), pred_rf),
                _hitung_klasifikasi("Logistic Regression (Baseline)", yc_te.to_numpy(), pred_lr),
            ]
        ).to_string(index=False)
    )

    labels = [lbl for lbl in RISK_CLASSES if lbl in set(yc_te) | set(pred_rf)]
    report = classification_report(yc_te, pred_rf, labels=labels, output_dict=True, zero_division=0)
    df_cls = pd.DataFrame({k: report[k] for k in labels}).T.round(4)
    print("\n-> Detail Precision, Recall & F1 per Kelas (Random Forest):")
    print(df_cls.to_string())

    cm = pd.DataFrame(confusion_matrix(yc_te, pred_rf, labels=labels), index=labels, columns=labels)
    print("\n-> Confusion Matrix (Baris = Asli, Kolom = Tebakan Random Forest):")
    print(cm.to_string())


if __name__ == "__main__":
    profil = sys.argv[1] if len(sys.argv) > 1 else "artisan_bakery"
    tampilkan_semua_evaluasi(profile_id=profil)
