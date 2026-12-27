"""
Entrypoint CLI Training Pipeline (`python -m ml_engine.pipeline`).
Membungkus `ml_engine.flow_training` agar perintah jalankan pipeline, Vercel serverless,
dan Render deploy tetap identik.
"""

from __future__ import annotations

from ml_engine.flow_training import (
    ARTIFACTS_DIR,
    load_artifacts,
    train_and_save_artifacts,
)

__all__ = [
    "ARTIFACTS_DIR",
    "load_artifacts",
    "train_and_save_artifacts",
]


if __name__ == "__main__":
    ringkasan = train_and_save_artifacts()
    print("=== FLOW TRAINING ML SISA-BIJAK SELESAI ===")
    print("Profil Toko  :", ringkasan["store_name"])
    print("Statistik    :", ringkasan["dataset_stats"])
    print("Model Aktif  :", ringkasan["models_active"])
    print("Evaluasi     :", ringkasan["evaluasi_detail_lokasi"])
