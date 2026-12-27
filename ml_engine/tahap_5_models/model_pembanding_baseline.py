"""
==========================================================================
MODEL PEMBANDING / BASELINE (UNTUK UJI KELAYAKAN DI NOTEBOOK EVALUASI)
==========================================================================
Mengapa ada model pembanding (Baseline)?
    Dalam Sains Data, kita tidak boleh asal bilang model utama itu bagus tanpa
    pembanding. Kita latih model sederhana sebagai tolok ukur:
    1) `ModelBaselineRidge`    -> Pembanding linear untuk Model Utama XGBoost (Regresi).
    2) `ModelBaselineLogistic` -> Pembanding linear untuk Model Utama Random Forest (Klasifikasi).

    Seluruh evaluasi perbandingan angkanya disajikan lengkap per cell di `.ipynb`.
"""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.pipeline import Pipeline

from ml_engine.tahap_3_preprocessing.pemrosesan_data import (
    buat_preprocessor_klasifikasi,
    buat_preprocessor_regresi,
)


class ModelBaselineRidge:
    """Pembanding Regresi Linear sederhana (Ridge Regression L2) untuk Demand Forecasting."""

    def __init__(self, alpha: float = 5.0) -> None:
        self.pipeline: Pipeline = Pipeline(
            [
                ("preprocessing", buat_preprocessor_regresi()),
                ("ridge", Ridge(alpha=alpha)),
            ]
        )

    def latih(self, X_train: pd.DataFrame, y_train: pd.Series) -> "ModelBaselineRidge":
        self.pipeline.fit(X_train, y_train)
        return self

    def prediksi(self, X: pd.DataFrame) -> np.ndarray:
        return np.maximum(0.0, self.pipeline.predict(X))


class ModelBaselineLogistic:
    """Pembanding Klasifikasi Linear sederhana (Logistic Regression) untuk Risiko Stok."""

    def __init__(self) -> None:
        self.pipeline: Pipeline = Pipeline(
            [
                ("scaling", buat_preprocessor_klasifikasi()),
                (
                    "logistic_regression",
                    LogisticRegression(
                        max_iter=1500,
                        class_weight="balanced",
                        random_state=42,
                    ),
                ),
            ]
        )

    def latih(self, X_train: pd.DataFrame, y_train: pd.Series) -> "ModelBaselineLogistic":
        self.pipeline.fit(X_train, y_train)
        return self

    def prediksi_kelas(self, X: pd.DataFrame) -> np.ndarray:
        return self.pipeline.predict(X)
