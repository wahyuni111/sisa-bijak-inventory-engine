"""
==========================================================================
BUNDEL PREDIKSI PRODUKSI (GABUNGAN MODEL UTAMA + MODEL PENDUKUNG P90)
==========================================================================
Menyatukan `ModelUtamaXGBoost` (prediksi normal P50), `ModelPendukungQuantileP90`
(batas atas ramai P90), dan rata-rata error per menu (`menu_error_std`) ke dalam
satu objek siap pakai oleh Backend API (`MLBridge`).
"""

from __future__ import annotations

from typing import Dict

import pandas as pd

from ml_engine.tahap_5_models.model_pendukung_quantile import ModelPendukungQuantileP90
from ml_engine.tahap_5_models.model_utama_xgboost import ModelUtamaXGBoost


class BundelDemandForecaster:
    """Menyimpan pasangan Model Utama XGBoost + Model Pendukung P90 untuk prediksi harian."""

    def __init__(
        self,
        model_utama: ModelUtamaXGBoost,
        model_p90: ModelPendukungQuantileP90,
        menu_error_std: Dict[str, float],
    ) -> None:
        self.model_utama = model_utama
        self.model_p90 = model_p90
        self.menu_error_std = menu_error_std

    def predict(self, feature_row: pd.DataFrame, menu_id: str) -> Dict[str, float]:
        """Mengembalikan perkiraan normal (P50), batas atas ramai (P90), dan standar deviasi error."""
        p50 = float(max(1.0, self.model_utama.prediksi(feature_row)[0]))
        p90 = float(max(p50, self.model_p90.prediksi_batas_atas(feature_row)[0]))
        err_std = self.menu_error_std.get(menu_id, max(2.0, p50 * 0.12))

        return {
            "predicted_p50": round(p50, 2),
            "predicted_p90": round(p90, 2),
            "residual_std": round(err_std, 3),
        }
