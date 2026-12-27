"""
==========================================================================
MODEL UTAMA 2 — RANDOM FOREST CLASSIFIER (KLASIFIKASI RISIKO STOK BAHAN)
==========================================================================
Peran Model:
    Ini adalah MODEL UTAMA pada Pilar 2 (Klasifikasi Kondisi Stok Bahan Baku).
    Tugasnya mengelompokkan setiap bahan ke 4 status keputusan:
    1) `CRITICAL_STOCKOUT` -> Stok hampir habis / kritis (wajib segera beli)
    2) `HEALTHY_RESTOCK`   -> Pemakaian sehat (beli normal sesuai kebutuhan)
    3) `OVERSTOCK_HOLD`    -> Stok menumpuk tapi bahan awet (tahan belanja)
    4) `SPOILAGE_DANGER`   -> Stok menumpuk & rawan basi (STOP RESTOCK + Promo)

Mengapa pakai Random Forest (`class_weight='balanced'`)?
    Karena kasus bahan hampir basi (`SPOILAGE_DANGER`) jauh lebih jarang muncul
    dibanding belanja normal. Pengaturan `balanced` membuat ratusan pohon keputusan
    tetap peka menangkap gejala bahan mau basi tanpa mengabaikan kelas minoritas.
"""

from __future__ import annotations

from typing import Any, Dict, List

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline

from ml_engine.tahap_4_feature_engineering.rekayasa_fitur import RISK_FEATURES


class ModelUtamaRandomForest:
    """Pembungkus sederhana untuk melatih dan memprediksi risiko stok bahan baku."""

    def __init__(self) -> None:
        self.pipeline: Pipeline = Pipeline(
            [
                (
                    "random_forest",
                    RandomForestClassifier(
                        n_estimators=220,
                        max_depth=8,
                        min_samples_leaf=3,
                        class_weight="balanced",
                        random_state=42,
                    ),
                )
            ]
        )

    def latih(self, X_train: pd.DataFrame, y_train: pd.Series) -> "ModelUtamaRandomForest":
        """Melatih Random Forest dari fitur ketahanan stok dan label kelas risiko."""
        self.pipeline.fit(X_train, y_train)
        return self

    def prediksi_kelas(self, X: pd.DataFrame) -> np.ndarray:
        """Memprediksi label kelas risiko untuk sekumpulan baris data (dipakai di evaluasi)."""
        return self.pipeline.predict(X)

    def predict(self, feature_row: pd.DataFrame) -> Dict[str, Any]:
        """Memprediksi status risiko + persentase keyakinan untuk 1 bahan (dipakai Backend)."""
        model: RandomForestClassifier = self.pipeline.named_steps["random_forest"]
        pred_class = str(self.pipeline.predict(feature_row)[0])
        probs = self.pipeline.predict_proba(feature_row)[0]
        prob_map = {str(cls): round(float(p), 4) for cls, p in zip(model.classes_, probs)}
        return {
            "risk_class": pred_class,
            "confidence": round(float(np.max(probs)), 4),
            "probabilities": prob_map,
        }

    def ambil_pentingnya_fitur(self) -> List[Dict[str, float]]:
        """Mengambil faktor yang paling menentukan status risiko bahan."""
        model: RandomForestClassifier = self.pipeline.named_steps["random_forest"]
        daftar = [
            {"fitur": nama, "bobot": round(float(nilai), 4)}
            for nama, nilai in zip(RISK_FEATURES, model.feature_importances_)
        ]
        daftar.sort(key=lambda item: item["bobot"], reverse=True)
        return daftar
