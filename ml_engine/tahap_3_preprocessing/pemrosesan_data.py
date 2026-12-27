"""
==========================================================================
TAHAP 3 — PREPROCESSING DATA (PERSIAPAN SEBELUM MASUK MODEL)
==========================================================================
Apa proses di file ini?
    Menyiapkan tabel fitur agar siap dipelajari oleh algoritma Machine Learning:
    1) Membagi data menjadi Data Latih (80% hari awal) & Data Uji (20% hari terakhir)
       secara KRONOLOGIS supaya data masa depan tidak bocor ke proses belajar.
    2) Mengubah teks nama menu (`menu_id`) menjadi angka 0/1 dengan `OneHotEncoder`.
    3) Menyamakan skala semua angka (mis. hujan vs lag porsi) dengan `StandardScaler`.
    4) Mensimulasikan sedikit ketidakpastian timbangan dapur (4.5%) untuk Model Risiko.

Apa hasil / outputnya?
    - Data siap latih & siap uji `(X_train, X_test, y_train, y_test, meta_test, cutoff_date)`
    - Objek `ColumnTransformer` dan `StandardScaler` siap pakai di Pipeline model.
"""

from __future__ import annotations

from typing import Dict, Tuple

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from ml_engine.tahap_4_feature_engineering.rekayasa_fitur import (
    DEMAND_CATEGORICAL_FEATURES,
    DEMAND_NUMERIC_FEATURES,
)


def bagi_data_latih_dan_uji_kronologis(
    X: pd.DataFrame,
    y: pd.Series,
    meta: pd.DataFrame,
    rasio_train: float = 0.80,
) -> Dict[str, object]:
    """
    Memisahkan data berdasarkan urutan tanggal (80% awal = Latih, 20% terakhir = Uji).
    Dipakai bersama oleh Model Regresi maupun Model Klasifikasi agar konsisten.
    """
    tanggal_unik = sorted(meta["date"].unique())
    indeks_batas = int(len(tanggal_unik) * rasio_train)
    tanggal_cutoff = str(tanggal_unik[indeks_batas])

    mask_train = meta["date"] < tanggal_cutoff
    mask_test = meta["date"] >= tanggal_cutoff

    return {
        "X_train": X.loc[mask_train].copy(),
        "y_train": y.loc[mask_train].copy(),
        "X_test": X.loc[mask_test].copy(),
        "y_test": y.loc[mask_test].copy(),
        "meta_train": meta.loc[mask_train].copy(),
        "meta_test": meta.loc[mask_test].copy(),
        "cutoff_date": tanggal_cutoff,
    }


def buat_preprocessor_regresi() -> ColumnTransformer:
    """
    Menyiapkan transformasi kolom untuk Model Prediksi Permintaan:
    - Kolom kategori (`menu_id`) -> OneHotEncoder (jadi kolom 0 / 1 per menu)
    - Kolom angka (15 fitur cuaca, kalender, & lag) -> StandardScaler (skala seragam)
    """
    return ColumnTransformer(
        transformers=[
            (
                "kategori",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                DEMAND_CATEGORICAL_FEATURES,
            ),
            ("angka", StandardScaler(), DEMAND_NUMERIC_FEATURES),
        ]
    )


def buat_preprocessor_klasifikasi() -> StandardScaler:
    """Scaler khusus untuk pembanding linear (Logistic Regression) pada klasifikasi risiko."""
    return StandardScaler()


def simulasi_noise_timbangan_opname(
    X_risk: pd.DataFrame,
    skala_noise: float = 0.045,
    seed: int = 42,
) -> pd.DataFrame:
    """
    Menambahkan gangguan kecil (~4.5%) pada rasio stok saat training & uji klasifikasi,
    menggambarkan kondisi nyata timbangan staf dapur yang tidak selalu presisi 100%.
    """
    rng = np.random.default_rng(seed)
    X_hasil = X_risk.copy()
    kolom_sensitif = [
        "days_of_supply",
        "shelf_life_pressure",
        "stock_to_safety_ratio",
        "demand_velocity_ratio",
    ]
    for col in kolom_sensitif:
        if col in X_hasil.columns:
            X_hasil[col] = X_hasil[col] * rng.normal(1.0, skala_noise, size=len(X_hasil))
    return X_hasil


def contoh_hasil_preprocessing(X_sample: pd.DataFrame) -> Tuple[pd.DataFrame, list[str]]:
    """Membantu menampilkan contoh tabel angka sebelum & sesudah OneHot + Scaling di Notebook."""
    prep = buat_preprocessor_regresi()
    matriks = prep.fit_transform(X_sample)
    nama_kolom = [c.replace("kategori__", "").replace("angka__", "") for c in prep.get_feature_names_out()]
    df_hasil = pd.DataFrame(np.round(matriks, 3), columns=nama_kolom)
    return df_hasil, nama_kolom
