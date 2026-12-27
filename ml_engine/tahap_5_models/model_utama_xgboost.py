"""
==========================================================================
MODEL UTAMA 1 — XGBOOST REGRESSOR (PREDIKSI PORSI PENJUALAN NORMAL)
==========================================================================
Peran Model:
    Ini adalah MODEL UTAMA pada Pilar 1 (Demand Forecasting).
    Tugasnya menebak angka penjualan rata-rata normal (P50) per menu esok hari
    berdasarkan hari, cuaca, promo, dan penjualan 1-30 hari sebelumnya.

Mengapa pakai XGBoost?
    Pola UMKM kuliner tidak lurus: kombinasi "hujan + akhir pekan + promo"
    berpengaruh melengkung (non-linear) terhadap tiap menu. Pohon keputusan bertahap
    (Gradient Boosted Trees) di XGBoost sangat kuat menangkap interaksi seperti ini.
"""

from __future__ import annotations

from typing import List, Dict

import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline
from xgboost import XGBRegressor

from ml_engine.tahap_3_preprocessing.pemrosesan_data import buat_preprocessor_regresi


class ModelUtamaXGBoost:
    """Pembungkus sederhana untuk melatih dan memprediksi penjualan dengan XGBoost."""

    def __init__(
        self,
        n_estimators: int = 240,
        max_depth: int = 4,
        learning_rate: float = 0.055,
    ) -> None:
        self.pipeline: Pipeline = Pipeline(
            [
                ("preprocessing", buat_preprocessor_regresi()),
                (
                    "xgboost",
                    XGBRegressor(
                        n_estimators=n_estimators,
                        max_depth=max_depth,
                        learning_rate=learning_rate,
                        subsample=0.85,
                        colsample_bytree=0.85,
                        random_state=42,
                    ),
                ),
            ]
        )

    def latih(self, X_train: pd.DataFrame, y_train: pd.Series) -> "ModelUtamaXGBoost":
        """Melatih model XGBoost dari fitur (X_train) dan porsi asli (y_train)."""
        self.pipeline.fit(X_train, y_train)
        return self

    def prediksi(self, X: pd.DataFrame) -> np.ndarray:
        """Menghasilkan prediksi porsi terjual (dipastikan tidak negatif)."""
        hasil = self.pipeline.predict(X)
        return np.maximum(0.0, hasil)

    def ambil_pentingnya_fitur(self, top_n: int = 10) -> List[Dict[str, float]]:
        """Mengambil daftar fitur yang paling memengaruhi tebakan XGBoost."""
        prep = self.pipeline.named_steps["preprocessing"]
        model: XGBRegressor = self.pipeline.named_steps["xgboost"]

        nama_fitur = list(prep.get_feature_names_out())
        bobot = model.feature_importances_

        daftar = [
            {
                "fitur": nama.replace("angka__", "").replace("kategori__", ""),
                "bobot": round(float(nilai), 4),
            }
            for nama, nilai in zip(nama_fitur, bobot)
        ]
        daftar.sort(key=lambda item: item["bobot"], reverse=True)
        return daftar[:top_n]
