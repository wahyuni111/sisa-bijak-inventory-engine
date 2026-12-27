"""
==========================================================================
MODEL PENDUKUNG — QUANTILE REGRESSOR P90 (BATAS ATAS SAAT TOKO RAMAI)
==========================================================================
Peran Model:
    Ini adalah MODEL PENDUKUNG untuk Pilar 1 (mendampingi Model Utama XGBoost).
    - XGBoost menebak penjualan "rata-rata normal" (P50).
    - Quantile P90 menebak "batas atas saat toko tiba-tiba ramai" (persentil ke-90).

Apa gunanya di dapur UMKM?
    Selisih antara `P90 - P50` dipakai oleh sistem dapur untuk menentukan
    Dynamic Safety Stock (stok cadangan aman) agar tidak kehabisan bahan saat ramai.
"""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.pipeline import Pipeline

from ml_engine.tahap_3_preprocessing.pemrosesan_data import buat_preprocessor_regresi


class ModelPendukungQuantileP90:
    """Memprediksi batas atas permintaan ramai (persentil 90%)."""

    def __init__(self) -> None:
        self.pipeline: Pipeline = Pipeline(
            [
                ("preprocessing", buat_preprocessor_regresi()),
                (
                    "quantile_p90",
                    GradientBoostingRegressor(
                        loss="quantile",
                        alpha=0.90,
                        n_estimators=160,
                        max_depth=3,
                        learning_rate=0.06,
                        random_state=42,
                    ),
                ),
            ]
        )

    def latih(self, X_train: pd.DataFrame, y_train: pd.Series) -> "ModelPendukungQuantileP90":
        """Melatih model agar 90% hari ramai berada di bawah garis batas atas ini."""
        self.pipeline.fit(X_train, y_train)
        return self

    def prediksi_batas_atas(
        self,
        X: pd.DataFrame,
        prediksi_normal: np.ndarray | None = None,
    ) -> np.ndarray:
        """Menghasilkan batas atas P90 (selalu >= prediksi normal)."""
        p90 = np.maximum(0.0, self.pipeline.predict(X))
        if prediksi_normal is not None:
            p90 = np.maximum(prediksi_normal, p90)
        return p90
