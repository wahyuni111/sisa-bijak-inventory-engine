"""TAHAP 2 — Proses EDA (Exploratory Data Analysis)."""

from __future__ import annotations

from typing import Any, Dict

import numpy as np
import pandas as pd


def cek_kualitas_data(sales_df: pd.DataFrame, inventory_df: pd.DataFrame) -> pd.DataFrame:
    """
    Mengecek kebersihan data mentah sebelum diolah lebih lanjut:
    jumlah baris, jumlah kolom, rentang tanggal, nilai kosong (missing), & duplikat.
    """
    ringkasan = [
        {
            "nama_tabel": "Tabel Penjualan Menu (sales_df)",
            "jumlah_baris": int(len(sales_df)),
            "jumlah_kolom": int(sales_df.shape[1]),
            "tanggal_awal": str(sales_df["date"].min()),
            "tanggal_akhir": str(sales_df["date"].max()),
            "data_kosong": int(sales_df.isnull().sum().sum()),
            "baris_duplikat": int(sales_df.duplicated(subset=["date", "menu_id"]).sum()),
        },
        {
            "nama_tabel": "Tabel Kondisi Stok Bahan (inventory_df)",
            "jumlah_baris": int(len(inventory_df)),
            "jumlah_kolom": int(inventory_df.shape[1]),
            "tanggal_awal": str(inventory_df["date"].min()),
            "tanggal_akhir": str(inventory_df["date"].max()),
            "data_kosong": int(inventory_df.isnull().sum().sum()),
            "baris_duplikat": int(inventory_df.duplicated(subset=["date", "ingredient_id"]).sum()),
        },
    ]
    return pd.DataFrame(ringkasan)


def ringkasan_penjualan_menu(sales_df: pd.DataFrame) -> pd.DataFrame:
    """
    Membandingkan rata-rata porsi terjual tiap menu pada hari kerja vs akhir pekan
    serta saat ada promo vs hari biasa.
    """
    df = sales_df.copy()
    hasil = []
    for menu_name, grp in df.groupby("menu_name"):
        rata_hari_kerja = grp.loc[grp["is_weekend"] == 0, "portions_sold"].mean()
        rata_akhir_pekan = grp.loc[grp["is_weekend"] == 1, "portions_sold"].mean()
        rata_tanpa_promo = grp.loc[grp["promo_active"] == 0, "portions_sold"].mean()
        rata_saat_promo = grp.loc[grp["promo_active"] == 1, "portions_sold"].mean()
        lonjakan_weekend_pct = ((rata_akhir_pekan - rata_hari_kerja) / max(rata_hari_kerja, 1)) * 100

        hasil.append(
            {
                "menu_name": menu_name,
                "total_porsi_365hr": int(grp["portions_sold"].sum()),
                "rata_hari_kerja": round(float(rata_hari_kerja), 1),
                "rata_akhir_pekan": round(float(rata_akhir_pekan), 1),
                "lonjakan_weekend_pct": round(float(lonjakan_weekend_pct), 1),
                "rata_tanpa_promo": round(float(rata_tanpa_promo), 1),
                "rata_saat_promo": round(float(rata_saat_promo), 1),
            }
        )
    return pd.DataFrame(hasil).sort_values("total_porsi_365hr", ascending=False).reset_index(drop=True)


def ringkasan_kategori_bahan(inventory_df: pd.DataFrame) -> pd.DataFrame:
    """
    Mengelompokkan bahan baku berdasarkan daya simpan (`shelf_life_days`):
    - Gampang Basi (<= 5 hari)
    - Semi-Perishable (6 - 21 hari)
    - Awet / Kering (> 21 hari)
    """
    bahan = (
        inventory_df[["ingredient_name", "unit", "cost_per_unit", "shelf_life_days", "safety_stock"]]
        .drop_duplicates()
        .sort_values("shelf_life_days")
        .reset_index(drop=True)
    )
    bahan["kategori_daya_simpan"] = np.where(
        bahan["shelf_life_days"] <= 5,
        "Gampang Basi (<= 5 hari)",
        np.where(bahan["shelf_life_days"] <= 21, "Semi-Perishable (6-21 hari)", "Awet / Kering (> 21 hari)"),
    )
    return bahan


def jalankan_eda_lengkap(sales_df: pd.DataFrame, inventory_df: pd.DataFrame) -> Dict[str, Any]:
    """
    Menjalankan seluruh proses EDA dalam satu panggilan.

    Output:
        Dictionary berisi:
        - `kualitas_data`: ringkasan ukuran data & pengecekan nilai kosong
        - `pola_menu`: perbandingan performa menu di hari kerja vs akhir pekan & promo
        - `kategori_bahan`: klasifikasi bahan gampang basi vs awet
        - `sebaran_risiko`: jumlah kemunculan 4 status risiko bahan selama 365 hari
    """
    sebaran_risiko = (
        inventory_df["risk_class"]
        .value_counts()
        .rename_axis("status_risiko")
        .reset_index(name="jumlah_catatan")
    )
    return {
        "kualitas_data": cek_kualitas_data(sales_df, inventory_df),
        "pola_menu": ringkasan_penjualan_menu(sales_df),
        "kategori_bahan": ringkasan_kategori_bahan(inventory_df),
        "sebaran_risiko": sebaran_risiko,
    }
