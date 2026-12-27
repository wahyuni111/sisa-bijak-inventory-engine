"""
==========================================================================
TAHAP 6 — PEMBANGKIT NOTEBOOK PRESENTASI & EVALUASI METRIK (.ipynb)
==========================================================================
Menghasilkan dan langsung mengeksekusi 4 Jupyter Notebook ramah awam di
`ml_engine/notebooks/` supaya saat presentasi tinggal klik Run per cell:
    00_flow_utama_sisa_bijak.ipynb              -> Alur lengkap Step 1 -> Step 5
    01_eda_preprocessing_dan_fitur.ipynb        -> EDA, Preprocessing & Feature Engineering
    02_evaluasi_model_xgboost_dan_quantile.ipynb-> Metrik & Grafik Pilar 1 (Regresi)
    03_evaluasi_model_random_forest.ipynb       -> Metrik & Grafik Pilar 2 (Klasifikasi)

Cara menjalankan ulang semua notebook:
    python -m ml_engine.tahap_6_evaluasi_notebooks.buat_semua_notebook
"""

from __future__ import annotations

import base64
import contextlib
import io
import os
import tempfile
from pathlib import Path
from typing import List

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import nbformat as nbf
from IPython.core.interactiveshell import InteractiveShell


SETUP_CELL = """import sys
from pathlib import Path

# Otomatis mencari folder utama proyek SISA-BIJAK
cwd = Path.cwd().resolve()
for kandidat in [cwd, cwd.parent, cwd.parent.parent]:
    if (kandidat / 'ml_engine').exists():
        if str(kandidat) not in sys.path:
            sys.path.insert(0, str(kandidat))
        PROJECT_ROOT = kandidat
        break

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# Ganti ke 'coffee_bar' jika ingin melihat evaluasi data Kedai Kopi
PROFIL_TOKO = 'artisan_bakery'

# Palet warna organik hangat (Espresso, Terakota, Emas)
WARNA = {
    'espresso': '#1C1917',
    'terracotta': '#C85A32',
    'gold': '#D4AF37',
    'cobalt': '#2563EB',
    'crimson': '#9F1239',
    'stone': '#78716C',
}
sns.set_theme(style='whitegrid')
plt.rcParams['axes.edgecolor'] = '#D6D3D1'
print('Folder Proyek :', PROJECT_ROOT)
print('Profil Aktif  :', PROFIL_TOKO)"""


def _simpan_dan_eksekusi_notebook(
    notebooks_dir: Path,
    nama_file: str,
    cells: List[nbf.NotebookNode],
) -> Path:
    path = notebooks_dir / nama_file
    os.environ.setdefault("IPYTHONDIR", tempfile.mkdtemp())

    shell = InteractiveShell()
    recorded_outputs: List[nbf.NotebookNode] = []
    stdout_buf = io.StringIO()

    def _custom_display(*objs: object) -> None:
        text_so_far = stdout_buf.getvalue()
        if text_so_far:
            recorded_outputs.append(nbf.v4.new_output("stream", name="stdout", text=text_so_far))
            stdout_buf.truncate(0)
            stdout_buf.seek(0)
        for obj in objs:
            data = {"text/plain": repr(obj)}
            if hasattr(obj, "_repr_html_"):
                html = obj._repr_html_()
                if html:
                    data["text/html"] = html
            recorded_outputs.append(nbf.v4.new_output("display_data", data=data, metadata={}))

    def _custom_show(*_args: object, **_kwargs: object) -> None:
        text_so_far = stdout_buf.getvalue()
        if text_so_far:
            recorded_outputs.append(nbf.v4.new_output("stream", name="stdout", text=text_so_far))
            stdout_buf.truncate(0)
            stdout_buf.seek(0)
        for fignum in plt.get_fignums():
            fig = plt.figure(fignum)
            img_buf = io.BytesIO()
            fig.savefig(img_buf, format="png", bbox_inches="tight", dpi=130)
            b64 = base64.b64encode(img_buf.getvalue()).decode("ascii")
            recorded_outputs.append(
                nbf.v4.new_output(
                    "display_data",
                    data={"image/png": b64, "text/plain": "<Figure size>"},
                    metadata={},
                )
            )
            plt.close(fig)

    shell.user_ns["display"] = _custom_display
    plt.show = _custom_show

    prev_cwd = Path.cwd()
    os.chdir(notebooks_dir)
    try:
        exec_count = 1
        for cell in cells:
            if cell["cell_type"] != "code":
                continue
            recorded_outputs.clear()
            stdout_buf.truncate(0)
            stdout_buf.seek(0)

            with contextlib.redirect_stdout(stdout_buf):
                res = shell.run_cell(cell["source"])
            if res.error_in_exec is not None:
                raise res.error_in_exec

            remaining = stdout_buf.getvalue()
            if remaining:
                recorded_outputs.append(nbf.v4.new_output("stream", name="stdout", text=remaining))

            cell["execution_count"] = exec_count
            cell["outputs"] = list(recorded_outputs)
            exec_count += 1
    finally:
        os.chdir(prev_cwd)

    nb = nbf.v4.new_notebook()
    nb["cells"] = cells
    nb["metadata"] = {
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python", "version": "3.14"},
    }
    with open(path, "w", encoding="utf-8") as f:
        nbf.write(nb, f)

    return path


def _build_nb_00_flow_utama() -> List[nbf.NotebookNode]:
    return [
        nbf.v4.new_markdown_cell(
            "# 00 — Gambaran Alur Lengkap ML SISA-BIJAK (Flow Step 1 → Step 5)\n\n"
            "Notebook pembuka ini menunjukkan **gambaran besar** cara kerja Machine Learning di SISA-BIJAK dari hulu ke hilir:\n"
            "1. **Tahap 1 (`tahap_1_data`)**: Memuat data historis penjualan & stok 365 hari.\n"
            "2. **Tahap 2 (`tahap_2_eda`)**: Mengecek kondisi data (EDA) sebelum masuk model.\n"
            "3. **Tahap 4 (`tahap_4_feature_engineering`)**: Mengubah data mentah menjadi **fitur input (X)** dan **target (y)**.\n"
            "4. **Tahap 3 (`tahap_3_preprocessing`)**: Membagi data latih vs uji & menyamakan skala angka.\n"
            "5. **Tahap 5 (`tahap_5_models`)**: Melatih **Model Utama** (`XGBoost` & `Random Forest`) serta **Model Pendukung** (`Quantile P90`) → menghasilkan prediksi esok hari."
        ),
        nbf.v4.new_code_cell(
            SETUP_CELL
            + "\nfrom datetime import date, timedelta\n"
            "from ml_engine.tahap_1_data.simulator_data import muat_data_dummy\n"
            "from ml_engine.tahap_2_eda.eksplorasi_data import cek_kualitas_data\n"
            "from ml_engine.tahap_4_feature_engineering.rekayasa_fitur import (\n"
            "    build_demand_features,\n"
            "    build_risk_features,\n"
            "    build_single_demand_feature_row,\n"
            "    build_single_risk_feature_row,\n"
            ")\n"
            "from ml_engine.tahap_5_models.model_utama_xgboost import ModelUtamaXGBoost\n"
            "from ml_engine.tahap_5_models.model_pendukung_quantile import ModelPendukungQuantileP90\n"
            "from ml_engine.tahap_5_models.model_utama_random_forest import ModelUtamaRandomForest"
        ),
        nbf.v4.new_markdown_cell("## Langkah 1 & 2 — Muat Data & Cek Kualitas (EDA Ringkas)"),
        nbf.v4.new_code_cell(
            "sales_df, inventory_df, catalog = muat_data_dummy(profile_id=PROFIL_TOKO, n_days=365, seed=42)\n"
            "print('Nama Usaha :', catalog.store_name)\n"
            "print('Jumlah Menu:', len(catalog.menus), '| Jumlah Bahan:', len(catalog.ingredients))\n"
            "display(cek_kualitas_data(sales_df, inventory_df))"
        ),
        nbf.v4.new_markdown_cell(
            "## Langkah 3 — Feature Engineering (Menghasilkan Input Siap Latih)\n"
            "- Untuk **Prediksi Porsi**, dihasilkan `X_reg` (16 fitur) & target `y_reg` (angka porsi).\n"
            "- Untuk **Klasifikasi Risiko Bahan**, dihasilkan `X_cls` (7 fitur stok) & target `y_cls` (4 status risiko)."
        ),
        nbf.v4.new_code_cell(
            "X_reg, y_reg, meta_reg = build_demand_features(sales_df)\n"
            "X_cls, y_cls, meta_cls = build_risk_features(inventory_df)\n\n"
            "print(f'Output Pilar 1 (Regresi)     -> X_reg: {X_reg.shape}, target y_reg: {y_reg.shape}')\n"
            "print(f'Output Pilar 2 (Klasifikasi) -> X_cls: {X_cls.shape}, target y_cls: {y_cls.shape}')"
        ),
        nbf.v4.new_markdown_cell(
            "## Langkah 4 & 5 — Latih Model Utama + Pendukung & Simulasi Hasil Esok Hari\n"
            "Di bawah ini kita melatih 3 model produksi lalu melihat langsung contoh prediksi untuk **besok**."
        ),
        nbf.v4.new_code_cell(
            "# 1. Latih Model Utama & Model Pendukung\n"
            "model_xgb = ModelUtamaXGBoost().latih(X_reg, y_reg)\n"
            "model_p90 = ModelPendukungQuantileP90().latih(X_reg, y_reg)\n"
            "model_rf  = ModelUtamaRandomForest().latih(X_cls, y_cls)\n\n"
            "# 2. Simulasi Prediksi Besok untuk semua menu (cuaca gerimis 15mm, suhu 27.5C)\n"
            "besok = (date.fromisoformat(sales_df['date'].max()) + timedelta(days=1)).isoformat()\n"
            "hasil_menu = []\n"
            "for menu in catalog.menus:\n"
            "    hist = sales_df[sales_df['menu_id'] == menu['id']].sort_values('date')['portions_sold'].tail(30).tolist()\n"
            "    row = build_single_demand_feature_row(menu['id'], besok, 15.0, 27.5, False, False, hist)\n"
            "    p50 = float(model_xgb.prediksi(row)[0])\n"
            "    p90 = float(model_p90.prediksi_batas_atas(row, np.array([p50]))[0])\n"
            "    hasil_menu.append({'Menu': menu['name'], 'Prediksi Normal (XGBoost)': round(p50, 1), 'Batas Ramai (Quantile P90)': round(p90, 1)})\n\n"
            "df_pred = pd.DataFrame(hasil_menu)\n"
            "display(df_pred)\n\n"
            "# 3. Grafik ringkas prediksi besok per menu\n"
            "x = np.arange(len(df_pred))\n"
            "w = 0.36\n"
            "fig, ax = plt.subplots(figsize=(10, 4))\n"
            "ax.bar(x - w/2, df_pred['Prediksi Normal (XGBoost)'], width=w, label='Model Utama: XGBoost (Normal P50)', color=WARNA['terracotta'])\n"
            "ax.bar(x + w/2, df_pred['Batas Ramai (Quantile P90)'], width=w, label='Model Pendukung: Quantile (Ramai P90)', color=WARNA['gold'])\n"
            "ax.set_xticks(x)\n"
            "ax.set_xticklabels(df_pred['Menu'], rotation=15, ha='right')\n"
            "ax.set_ylabel('Perkiraan Porsi Besok')\n"
            "ax.set_title(f'Contoh Output Flow ML untuk Besok ({besok})', fontweight='bold')\n"
            "ax.legend()\n"
            "plt.tight_layout()\n"
            "plt.show()\n\n"
            "# 4. Contoh tebakan status risiko stok oleh Model Utama 2 (Random Forest)\n"
            "contoh_basi = inventory_df[inventory_df['risk_class'] == 'SPOILAGE_DANGER'].iloc[0]\n"
            "fitur_basi = build_single_risk_feature_row(\n"
            "    days_of_supply=float(contoh_basi['days_of_supply']),\n"
            "    shelf_life_days=int(contoh_basi['shelf_life_days']),\n"
            "    demand_velocity_ratio=float(contoh_basi['demand_velocity_ratio']),\n"
            "    stock_to_safety_ratio=float(contoh_basi['stock_to_safety_ratio']),\n"
            "    cost_per_unit=float(contoh_basi['cost_per_unit']),\n"
            "    menu_dependency_count=int(contoh_basi['menu_dependency_count']),\n"
            ")\n"
            "print(f\"Contoh Bahan Rawan Basi ({contoh_basi['ingredient_name']}, sisa {contoh_basi['days_of_supply']:.1f} hr, masa simpan {contoh_basi['shelf_life_days']} hr):\")\n"
            "print('Prediksi Random Forest ->', model_rf.predict(fitur_basi))"
        ),
    ]


def _build_nb_01_eda_preprocessing_fitur() -> List[nbf.NotebookNode]:
    return [
        nbf.v4.new_markdown_cell(
            "# 01 — Proses EDA, Preprocessing & Feature Engineering\n\n"
            "Notebook ini membedah 3 tahap awal persiapan data agar sangat jelas saat dipresentasikan:\n"
            "1. **EDA (`eksplorasi_data.py`)**: Membaca pola bisnis & memastikan tidak ada data rusak.\n"
            "2. **Feature Engineering (`rekayasa_fitur.py`)**: Fitur apa saja yang dibuat & **menghasilkan tabel apa**.\n"
            "3. **Preprocessing (`pemrosesan_data.py`)**: Bagaimana teks diubah menjadi angka dan bagaimana data dibagi `80% Latih / 20% Uji` secara adil tanpa bocor masa depan."
        ),
        nbf.v4.new_code_cell(
            SETUP_CELL
            + "\nfrom ml_engine.tahap_1_data.simulator_data import muat_data_dummy\n"
            "from ml_engine.tahap_2_eda.eksplorasi_data import jalankan_eda_lengkap\n"
            "from ml_engine.tahap_3_preprocessing.pemrosesan_data import (\n"
            "    bagi_data_latih_dan_uji_kronologis,\n"
            "    contoh_hasil_preprocessing,\n"
            ")\n"
            "from ml_engine.tahap_4_feature_engineering.rekayasa_fitur import (\n"
            "    build_demand_features,\n"
            "    build_risk_features,\n"
            "    ringkasan_output_fitur,\n"
            ")"
        ),
        nbf.v4.new_markdown_cell("## 1. Proses EDA — Mengecek Kualitas Data, Pola Menu & Kategori Basi"),
        nbf.v4.new_code_cell(
            "sales_df, inventory_df, catalog = muat_data_dummy(profile_id=PROFIL_TOKO, n_days=365, seed=42)\n"
            "eda = jalankan_eda_lengkap(sales_df, inventory_df)\n\n"
            "print('=== 1A. Cek Kualitas Data (Tidak ada missing values & duplikat) ===')\n"
            "display(eda['kualitas_data'])\n\n"
            "print('=== 1B. Pola Penjualan Menu: Hari Kerja vs Akhir Pekan vs Promo ===')\n"
            "display(eda['pola_menu'])\n\n"
            "print('=== 1C. Pembagian Kategori Daya Simpan Bahan ===')\n"
            "display(eda['kategori_bahan'])"
        ),
        nbf.v4.new_markdown_cell("## 2. Grafik Hasil EDA (Pola Penjualan Menu & Sebaran Risiko Stok)"),
        nbf.v4.new_code_cell(
            "fig, axes = plt.subplots(1, 2, figsize=(15, 4.8))\n\n"
            "# Grafik Kiri: Rata-rata jual hari kerja vs akhir pekan\n"
            "pm = eda['pola_menu']\n"
            "idx = np.arange(len(pm))\n"
            "axes[0].bar(idx - 0.18, pm['rata_hari_kerja'], width=0.36, label='Hari Kerja (Sen-Jum)', color=WARNA['espresso'])\n"
            "axes[0].bar(idx + 0.18, pm['rata_akhir_pekan'], width=0.36, label='Akhir Pekan (Sab-Min)', color=WARNA['gold'])\n"
            "axes[0].set_xticks(idx)\n"
            "axes[0].set_xticklabels(pm['menu_name'], rotation=20, ha='right', fontsize=9)\n"
            "axes[0].set_ylabel('Rata-rata Porsi / Hari')\n"
            "axes[0].set_title('EDA 1: Lonjakan Penjualan Saat Akhir Pekan', fontweight='bold')\n"
            "axes[0].legend()\n\n"
            "# Grafik Kanan: Sebaran 4 kelas risiko bahan\n"
            "sr = eda['sebaran_risiko']\n"
            "warna_risiko = [WARNA['crimson'], WARNA['cobalt'], WARNA['gold'], WARNA['terracotta']][:len(sr)]\n"
            "axes[1].bar(sr['status_risiko'], sr['jumlah_catatan'], color=warna_risiko, edgecolor=WARNA['espresso'])\n"
            "for i, val in enumerate(sr['jumlah_catatan']):\n"
            "    axes[1].text(i, val + 15, str(val), ha='center', fontweight='bold', fontsize=9)\n"
            "axes[1].set_ylabel('Jumlah Catatan Harian (365 hr x 8 bahan)')\n"
            "axes[1].set_title('EDA 2: Sebaran 4 Status Risiko Bahan Baku', fontweight='bold')\n"
            "axes[1].tick_params(axis='x', rotation=15)\n\n"
            "plt.tight_layout()\n"
            "plt.show()"
        ),
        nbf.v4.new_markdown_cell(
            "## 3. Proses Feature Engineering — Apa Input & Hasilnya?\n"
            "Di file `rekayasa_fitur.py`, data mentah diubah menjadi **fitur angka siap belajar**:\n"
            "- Untuk **Model 1 (XGBoost)**: ditambahkan fitur **siklus waktu (`sin`/`cos`)** dan **lag penjualan kemarin (`sales_lag_1`, `sales_lag_7`, `rolling_mean_7d`, `rolling_mean_30d`)** dengan `shift(1)` (hanya melihat masa lalu).\n"
            "- Untuk **Model 2 (Random Forest)**: dihitung fitur **ketahanan stok (`days_of_supply`)**, **tekanan umur simpan (`shelf_life_pressure`)**, dan **rasio stok aman (`stock_to_safety_ratio`)**."
        ),
        nbf.v4.new_code_cell(
            "info_fitur = ringkasan_output_fitur(sales_df, inventory_df)\n"
            "print('Ringkasan Output Pilar 1 (Regresi):', info_fitur['pilar_1_regresi'])\n"
            "print('Ringkasan Output Pilar 2 (Klasifikasi):', info_fitur['pilar_2_klasifikasi'])\n\n"
            "X_reg, y_reg, meta_reg = build_demand_features(sales_df)\n"
            "X_cls, y_cls, meta_cls = build_risk_features(inventory_df)\n\n"
            "print('\\n=== Contoh 5 Baris Pertama Output Feature Engineering Pilar 1 (X_reg + Target y_reg) ===')\n"
            "contoh_reg = X_reg.head(5).copy()\n"
            "contoh_reg['TARGET_portions_sold'] = y_reg.head(5).values\n"
            "display(contoh_reg)\n\n"
            "print('\\n=== Contoh 5 Baris Pertama Output Feature Engineering Pilar 2 (X_cls + Target y_cls) ===')\n"
            "contoh_cls = X_cls.head(5).copy()\n"
            "contoh_cls['TARGET_risk_class'] = y_cls.head(5).values\n"
            "display(contoh_cls)"
        ),
        nbf.v4.new_markdown_cell(
            "## 4. Proses Preprocessing — Split Kronologis 80/20 & Contoh Scaling\n"
            "Kita membagi data berdasarkan **tanggal**, bukan acak! 80% hari lama = Data Latih, 20% hari terbaru = Data Uji.\n"
            "Lalu `OneHotEncoder` mengubah kolom teks `menu_id` menjadi kolom angka `0/1`, dan `StandardScaler` menyetarakan skala angka."
        ),
        nbf.v4.new_code_cell(
            "split = bagi_data_latih_dan_uji_kronologis(X_reg, y_reg, meta_reg, rasio_train=0.80)\n"
            "print(f'Tanggal Batas (Cutoff): {split[\"cutoff_date\"]}')\n"
            "print(f'Jumlah Baris Data Latih (80%): {len(split[\"X_train\"])} | Data Uji (20%): {len(split[\"X_test\"])}')\n\n"
            "df_scaled, _ = contoh_hasil_preprocessing(X_reg.head(4))\n"
            "print('\\n=== Contoh 4 Baris Sesudah Preprocessing (OneHotEncoder + StandardScaler) ===')\n"
            "display(df_scaled)\n\n"
            "# Grafik Timeline Pembagian Latih vs Uji\n"
            "harian = sales_df.groupby('date', as_index=False)['portions_sold'].sum().sort_values('date')\n"
            "train_h = harian[harian['date'] < split['cutoff_date']]\n"
            "test_h = harian[harian['date'] >= split['cutoff_date']]\n\n"
            "fig, ax = plt.subplots(figsize=(13, 3.8))\n"
            "ax.plot(train_h['date'], train_h['portions_sold'], color=WARNA['espresso'], linewidth=1.3, label='Data Latih (80% Hari Awal)')\n"
            "ax.plot(test_h['date'], test_h['portions_sold'], color=WARNA['terracotta'], linewidth=1.8, label='Data Uji (20% Hari Terakhir)')\n"
            "ax.axvline(split['cutoff_date'], color=WARNA['crimson'], linestyle='--', linewidth=2, label=f'Batas Split ({split[\"cutoff_date\"]})')\n"
            "tick_step = max(1, len(harian) // 10)\n"
            "ax.set_xticks(harian['date'].iloc[::tick_step])\n"
            "ax.tick_params(axis='x', rotation=30)\n"
            "ax.set_ylabel('Total Porsi / Hari')\n"
            "ax.set_title('Pembagian Kronologis Data Latih vs Data Uji (Bebas Bocor Masa Depan)', fontweight='bold')\n"
            "ax.legend()\n"
            "plt.tight_layout()\n"
            "plt.show()"
        ),
    ]


def _build_nb_02_evaluasi_regresi() -> List[nbf.NotebookNode]:
    return [
        nbf.v4.new_markdown_cell(
            "# 02 — Evaluasi Metrik Pilar 1: XGBoost (Utama) vs Quantile P90 (Pendukung) vs Ridge (Baseline)\n\n"
            "Semua perhitungan **evaluasi metrik regresi** disajikan lengkap per cell di notebook ini:\n"
            "- **Model Utama**: `XGBRegressor` (prediksi rata-rata normal `P50`).\n"
            "- **Model Pendukung**: `GradientBoostingRegressor (Quantile 0.90)` (batas atas stok aman saat ramai `P90`).\n"
            "- **Model Pembanding (Baseline)**: `Ridge Regression` (regresi linear sederhana).\n\n"
            "**Arti Metrik Singkat:**\n"
            "- **MAE**: rata-rata meleset berapa porsi (makin kecil makin akurat).\n"
            "- **RMSE**: seperti MAE, tapi menghukum kesalahan besar lebih berat.\n"
            "- **MAPE / WAPE (%)**: rata-rata persentase error (di bawah 10% tergolong sangat baik untuk UMKM kuliner).\n"
            "- **R²**: seberapa baik model menangkap pola naik-turun penjualan (maksimal `1.0`)."
        ),
        nbf.v4.new_code_cell(
            SETUP_CELL
            + "\nfrom sklearn.metrics import mean_absolute_error, mean_absolute_percentage_error, r2_score, root_mean_squared_error\n"
            "from sklearn.model_selection import TimeSeriesSplit\n"
            "from ml_engine.tahap_1_data.simulator_data import muat_data_dummy\n"
            "from ml_engine.tahap_3_preprocessing.pemrosesan_data import bagi_data_latih_dan_uji_kronologis\n"
            "from ml_engine.tahap_4_feature_engineering.rekayasa_fitur import build_demand_features\n"
            "from ml_engine.tahap_5_models.model_utama_xgboost import ModelUtamaXGBoost\n"
            "from ml_engine.tahap_5_models.model_pendukung_quantile import ModelPendukungQuantileP90\n"
            "from ml_engine.tahap_5_models.model_pembanding_baseline import ModelBaselineRidge\n\n"
            "def hitung_metrik_regresi(nama_model, y_asli, y_tebak):\n"
            "    mae = mean_absolute_error(y_asli, y_tebak)\n"
            "    rmse = root_mean_squared_error(y_asli, y_tebak)\n"
            "    mape = mean_absolute_percentage_error(np.maximum(y_asli, 1.0), y_tebak) * 100\n"
            "    wape = (np.sum(np.abs(y_asli - y_tebak)) / max(np.sum(y_asli), 1.0)) * 100\n"
            "    r2 = r2_score(y_asli, y_tebak)\n"
            "    return {\n"
            "        'Model': nama_model,\n"
            "        'MAE (Porsi)': round(float(mae), 3),\n"
            "        'RMSE (Porsi)': round(float(rmse), 3),\n"
            "        'MAPE (%)': round(float(mape), 2),\n"
            "        'WAPE (%)': round(float(wape), 2),\n"
            "        'R2 Skor': round(float(r2), 4),\n"
            "    }"
        ),
        nbf.v4.new_markdown_cell("## Cell 1 — Persiapan Data Latih (80%) & Data Uji (20%)"),
        nbf.v4.new_code_cell(
            "sales_df, _, catalog = muat_data_dummy(profile_id=PROFIL_TOKO, n_days=365, seed=42)\n"
            "X_reg, y_reg, meta_reg = build_demand_features(sales_df)\n"
            "split = bagi_data_latih_dan_uji_kronologis(X_reg, y_reg, meta_reg, rasio_train=0.80)\n\n"
            "X_train, y_train = split['X_train'], split['y_train']\n"
            "X_test, y_test   = split['X_test'], split['y_test']\n"
            "meta_test        = split['meta_test'].copy()\n\n"
            "print(f'Toko            : {catalog.store_name}')\n"
            "print(f'Batas Split Uji : {split[\"cutoff_date\"]}')\n"
            "print(f'Baris Latih/Uji : {len(X_train)} / {len(X_test)}')"
        ),
        nbf.v4.new_markdown_cell("## Cell 2 — Evaluasi Model Utama (`XGBoost Regressor`) + Error per Menu"),
        nbf.v4.new_code_cell(
            "model_xgb = ModelUtamaXGBoost().latih(X_train, y_train)\n"
            "pred_xgb = model_xgb.prediksi(X_test)\n\n"
            "metrik_xgb = hitung_metrik_regresi('XGBoost Regressor (Utama)', y_test.to_numpy(), pred_xgb)\n"
            "display(pd.DataFrame([metrik_xgb]))\n\n"
            "# Hitung sebaran error (residual std) per menu yang dipakai backend\n"
            "meta_test['pred_xgb'] = pred_xgb\n"
            "meta_test['selisih'] = meta_test['portions_sold'] - meta_test['pred_xgb']\n"
            "err_menu = meta_test.groupby('menu_name', as_index=False).agg(\n"
            "    mae_porsi=('selisih', lambda s: round(float(np.mean(np.abs(s))), 2)),\n"
            "    residual_std=('selisih', lambda s: round(float(s.std(ddof=1)), 2)),\n"
            ")\n"
            "print('\\nError per Menu di Data Uji:')\n"
            "display(err_menu)"
        ),
        nbf.v4.new_markdown_cell("## Cell 3 — Uji Konsistensi Berlipat (`5-Fold TimeSeriesSplit`)"),
        nbf.v4.new_code_cell(
            "tscv = TimeSeriesSplit(n_splits=5)\n"
            "hasil_cv = []\n"
            "for fold, (idx_tr, idx_val) in enumerate(tscv.split(X_train), start=1):\n"
            "    m_cv = ModelUtamaXGBoost(n_estimators=200).latih(X_train.iloc[idx_tr], y_train.iloc[idx_tr])\n"
            "    p_cv = m_cv.prediksi(X_train.iloc[idx_val])\n"
            "    hasil_cv.append({\n"
            "        'Fold': f'Fold {fold}',\n"
            "        'Jumlah_Uji': len(idx_val),\n"
            "        'MAE_XGBoost': round(float(mean_absolute_error(y_train.iloc[idx_val], p_cv)), 3),\n"
            "        'RMSE_XGBoost': round(float(root_mean_squared_error(y_train.iloc[idx_val], p_cv)), 3),\n"
            "    })\n\n"
            "df_cv = pd.DataFrame(hasil_cv)\n"
            "display(df_cv)\n"
            "print(f'Rata-rata 5-Fold MAE: {df_cv[\"MAE_XGBoost\"].mean():.3f} ± {df_cv[\"MAE_XGBoost\"].std():.3f} porsi')\n\n"
            "fig, ax = plt.subplots(figsize=(7.5, 3.6))\n"
            "ax.bar(df_cv['Fold'], df_cv['MAE_XGBoost'], color=WARNA['terracotta'], edgecolor=WARNA['espresso'])\n"
            "ax.axhline(df_cv['MAE_XGBoost'].mean(), color=WARNA['espresso'], linestyle='--', label='Rata-rata MAE')\n"
            "for i, v in enumerate(df_cv['MAE_XGBoost']):\n"
            "    ax.text(i, v + 0.12, f'{v:.2f}', ha='center', fontweight='bold', fontsize=9)\n"
            "ax.set_ylabel('MAE (Porsi)')\n"
            "ax.set_title('Stabilitas Error XGBoost di 5 Jendela Waktu Berbeda', fontweight='bold')\n"
            "ax.legend()\n"
            "plt.tight_layout()\n"
            "plt.show()"
        ),
        nbf.v4.new_markdown_cell(
            "## Cell 4 — Evaluasi Model Pendukung (`Quantile Regressor P90`)\n"
            "Model ini khusus menebak **batas atas saat toko ramai**. Kita mengecek berapa persen penjualan nyata di Data Uji yang berhasil tertampung di bawah garis P90 (target teoretis ~90%)."
        ),
        nbf.v4.new_code_cell(
            "model_p90 = ModelPendukungQuantileP90().latih(X_train, y_train)\n"
            "pred_p90 = model_p90.prediksi_batas_atas(X_test, prediksi_normal=pred_xgb)\n\n"
            "terlindung_pct = float(np.mean(y_test.to_numpy() <= pred_p90) * 100)\n"
            "lebar_buffer = float(np.mean(pred_p90 - pred_xgb))\n"
            "meta_test['pred_p90'] = pred_p90\n\n"
            "display(pd.DataFrame([{\n"
            "    'Model': 'Quantile Regressor P90 (Pendukung)',\n"
            "    'Target Coverage Ideal (%)': 90.0,\n"
            "    'Cakupan Nyata di Data Uji (%)': round(terlindung_pct, 1),\n"
            "    'Rata-rata Cadangan Tambahan (Porsi/Menu)': round(lebar_buffer, 2),\n"
            "}]))"
        ),
        nbf.v4.new_markdown_cell("## Cell 5 — Evaluasi Model Pembanding / Baseline (`Ridge Regression`) vs `XGBoost`"),
        nbf.v4.new_code_cell(
            "model_ridge = ModelBaselineRidge(alpha=5.0).latih(X_train, y_train)\n"
            "pred_ridge = model_ridge.prediksi(X_test)\n"
            "metrik_ridge = hitung_metrik_regresi('Ridge Regression (Baseline Linear)', y_test.to_numpy(), pred_ridge)\n\n"
            "df_komparasi = pd.DataFrame([metrik_xgb, metrik_ridge])\n"
            "print('=== Tabel Perbandingan Langsung: Model Utama vs Baseline ===')\n"
            "display(df_komparasi)"
        ),
        nbf.v4.new_markdown_cell("## Cell 6 — Grafik Visualisasi Lengkap Pilar 1 (3 Panel)"),
        nbf.v4.new_code_cell(
            "harian_uji = (\n"
            "    meta_test.groupby('date', as_index=False)[['portions_sold', 'pred_xgb', 'pred_p90']]\n"
            "    .sum()\n"
            "    .tail(21)\n"
            ")\n"
            "fi_df = pd.DataFrame(model_xgb.ambil_pentingnya_fitur(top_n=8)).sort_values('bobot', ascending=True)\n\n"
            "fig, axes = plt.subplots(1, 3, figsize=(18, 4.8))\n\n"
            "# Panel 1: Garis Aktual vs XGBoost P50 + Buffer P90\n"
            "axes[0].plot(harian_uji['date'], harian_uji['portions_sold'], marker='o', color=WARNA['espresso'], linewidth=2.2, label='Aktual POS')\n"
            "axes[0].plot(harian_uji['date'], harian_uji['pred_xgb'], marker='s', linestyle='--', color=WARNA['terracotta'], linewidth=2, label='XGBoost (Normal)')\n"
            "axes[0].fill_between(harian_uji['date'], harian_uji['pred_xgb'], harian_uji['pred_p90'], color=WARNA['gold'], alpha=0.3, label='Area Aman P90')\n"
            "axes[0].set_title('1. Aktual vs Prediksi (21 Hari Terakhir)', fontweight='bold')\n"
            "axes[0].set_ylabel('Total Porsi / Hari')\n"
            "axes[0].tick_params(axis='x', rotation=45)\n"
            "axes[0].legend(fontsize=8)\n\n"
            "# Panel 2: Adu MAE & RMSE (XGBoost vs Ridge)\n"
            "metrik_names = ['MAE (Porsi)', 'RMSE (Porsi)']\n"
            "x_m = np.arange(len(metrik_names))\n"
            "axes[1].bar(x_m - 0.18, [metrik_xgb['MAE (Porsi)'], metrik_xgb['RMSE (Porsi)']], width=0.36, label='XGBoost (Utama)', color=WARNA['terracotta'])\n"
            "axes[1].bar(x_m + 0.18, [metrik_ridge['MAE (Porsi)'], metrik_ridge['RMSE (Porsi)']], width=0.36, label='Ridge (Baseline)', color=WARNA['stone'])\n"
            "axes[1].set_xticks(x_m)\n"
            "axes[1].set_xticklabels(metrik_names)\n"
            "axes[1].set_title('2. Perbandingan Error (Makin Rendah Baik)', fontweight='bold')\n"
            "axes[1].legend(fontsize=8)\n\n"
            "# Panel 3: Faktor paling memengaruhi prediksi XGBoost\n"
            "axes[2].barh(fi_df['fitur'], fi_df['bobot'], color=WARNA['gold'], edgecolor=WARNA['espresso'])\n"
            "axes[2].set_title('3. Top 8 Faktor Penentu Penjualan', fontweight='bold')\n"
            "axes[2].set_xlabel('Bobot Pengaruh')\n\n"
            "plt.tight_layout()\n"
            "plt.show()"
        ),
    ]


def _build_nb_03_evaluasi_klasifikasi() -> List[nbf.NotebookNode]:
    return [
        nbf.v4.new_markdown_cell(
            "# 03 — Evaluasi Metrik Pilar 2: Random Forest (Utama) vs Logistic Regression (Baseline)\n\n"
            "Semua perhitungan **evaluasi metrik klasifikasi risiko stok** disajikan per cell di notebook ini:\n"
            "- **Model Utama**: `RandomForestClassifier (class_weight='balanced')`.\n"
            "- **Model Pembanding (Baseline)**: `LogisticRegression`.\n\n"
            "**4 Kelas Keputusan:**\n"
            "1. `CRITICAL_STOCKOUT` (hampir habis, wajib beli)\n"
            "2. `HEALTHY_RESTOCK` (normal beli sesuai hitungan)\n"
            "3. `OVERSTOCK_HOLD` (berlebih tapi awet, tahan beli)\n"
            "4. `SPOILAGE_DANGER` (menumpuk & rawan basi -> **STOP RESTOCK + Promo**)"
        ),
        nbf.v4.new_code_cell(
            SETUP_CELL
            + "\nfrom sklearn.metrics import (\n"
            "    accuracy_score,\n"
            "    classification_report,\n"
            "    confusion_matrix,\n"
            "    f1_score,\n"
            "    precision_score,\n"
            "    recall_score,\n"
            ")\n"
            "from ml_engine.tahap_1_data.simulator_data import muat_data_dummy\n"
            "from ml_engine.tahap_3_preprocessing.pemrosesan_data import (\n"
            "    bagi_data_latih_dan_uji_kronologis,\n"
            "    simulasi_noise_timbangan_opname,\n"
            ")\n"
            "from ml_engine.tahap_4_feature_engineering.rekayasa_fitur import RISK_CLASSES, build_risk_features\n"
            "from ml_engine.tahap_5_models.model_utama_random_forest import ModelUtamaRandomForest\n"
            "from ml_engine.tahap_5_models.model_pembanding_baseline import ModelBaselineLogistic\n\n"
            "def hitung_metrik_klasifikasi(nama_model, y_asli, y_tebak):\n"
            "    return {\n"
            "        'Model': nama_model,\n"
            "        'Accuracy': round(float(accuracy_score(y_asli, y_tebak)), 4),\n"
            "        'Macro F1': round(float(f1_score(y_asli, y_tebak, average='macro', zero_division=0)), 4),\n"
            "        'Weighted F1': round(float(f1_score(y_asli, y_tebak, average='weighted', zero_division=0)), 4),\n"
            "        'Macro Precision': round(float(precision_score(y_asli, y_tebak, average='macro', zero_division=0)), 4),\n"
            "        'Macro Recall': round(float(recall_score(y_asli, y_tebak, average='macro', zero_division=0)), 4),\n"
            "    }"
        ),
        nbf.v4.new_markdown_cell("## Cell 1 — Persiapan Data Latih & Data Uji (+ Simulasi Error Timbangan Dapur 4.5%)"),
        nbf.v4.new_code_cell(
            "_, inventory_df, catalog = muat_data_dummy(profile_id=PROFIL_TOKO, n_days=365, seed=42)\n"
            "X_cls, y_cls, meta_cls = build_risk_features(inventory_df)\n"
            "X_cls_noise = simulasi_noise_timbangan_opname(X_cls, skala_noise=0.045, seed=42)\n\n"
            "split = bagi_data_latih_dan_uji_kronologis(X_cls_noise, y_cls, meta_cls, rasio_train=0.80)\n"
            "X_train, y_train = split['X_train'], split['y_train']\n"
            "X_test, y_test   = split['X_test'], split['y_test']\n\n"
            "print(f'Toko            : {catalog.store_name}')\n"
            "print(f'Batas Split Uji : {split[\"cutoff_date\"]}')\n"
            "print(f'Baris Latih/Uji : {len(X_train)} / {len(X_test)}')"
        ),
        nbf.v4.new_markdown_cell("## Cell 2 — Evaluasi Model Utama (`Random Forest Classifier`) & Detail per Kelas"),
        nbf.v4.new_code_cell(
            "model_rf = ModelUtamaRandomForest().latih(X_train, y_train)\n"
            "pred_rf = model_rf.prediksi_kelas(X_test)\n\n"
            "metrik_rf = hitung_metrik_klasifikasi('Random Forest (Utama)', y_test, pred_rf)\n"
            "display(pd.DataFrame([metrik_rf]))\n\n"
            "label_aktif = [lbl for lbl in RISK_CLASSES if lbl in set(y_test) | set(pred_rf)]\n"
            "laporan_kelas = classification_report(y_test, pred_rf, labels=label_aktif, output_dict=True, zero_division=0)\n"
            "df_per_kelas = pd.DataFrame({k: laporan_kelas[k] for k in label_aktif}).T.round(4)\n"
            "print('\\n=== Detail Precision, Recall & F1 per Status Risiko ===')\n"
            "display(df_per_kelas)"
        ),
        nbf.v4.new_markdown_cell("## Cell 3 — Evaluasi Model Pembanding (`Logistic Regression`) vs `Random Forest`"),
        nbf.v4.new_code_cell(
            "model_lr = ModelBaselineLogistic().latih(X_train, y_train)\n"
            "pred_lr = model_lr.prediksi_kelas(X_test)\n"
            "metrik_lr = hitung_metrik_klasifikasi('Logistic Regression (Baseline)', y_test, pred_lr)\n\n"
            "print('=== Tabel Perbandingan Langsung: Random Forest vs Baseline ===')\n"
            "display(pd.DataFrame([metrik_rf, metrik_lr]))"
        ),
        nbf.v4.new_markdown_cell("## Cell 4 — Grafik Evaluasi Lengkap Pilar 2 (Confusion Matrix, Adu Skor, & Faktor Penentu)"),
        nbf.v4.new_code_cell(
            "cm = confusion_matrix(y_test, pred_rf, labels=label_aktif)\n"
            "fi_rf = pd.DataFrame(model_rf.ambil_pentingnya_fitur()).sort_values('bobot', ascending=True)\n\n"
            "fig, axes = plt.subplots(1, 3, figsize=(18, 5))\n\n"
            "# Panel 1: Confusion Matrix\n"
            "sns.heatmap(cm, annot=True, fmt='d', cmap='YlOrBr', xticklabels=label_aktif, yticklabels=label_aktif, cbar=False, linewidths=0.8, linecolor='#E7E5E4', ax=axes[0])\n"
            "axes[0].set_title('1. Confusion Matrix — Random Forest', fontweight='bold')\n"
            "axes[0].set_xlabel('Prediksi Model')\n"
            "axes[0].set_ylabel('Label Asli')\n"
            "axes[0].tick_params(axis='x', rotation=25)\n\n"
            "# Panel 2: Perbandingan Skor Metrik vs Baseline\n"
            "kunci = ['Accuracy', 'Macro F1', 'Macro Precision', 'Macro Recall']\n"
            "x_k = np.arange(len(kunci))\n"
            "axes[1].bar(x_k - 0.18, [metrik_rf[k] for k in kunci], width=0.36, label='Random Forest (Utama)', color=WARNA['terracotta'])\n"
            "axes[1].bar(x_k + 0.18, [metrik_lr[k] for k in kunci], width=0.36, label='Logistic Reg. (Baseline)', color=WARNA['stone'])\n"
            "axes[1].set_ylim(0.5, 1.05)\n"
            "axes[1].set_xticks(x_k)\n"
            "axes[1].set_xticklabels(kunci, rotation=15)\n"
            "axes[1].set_title('2. Random Forest vs Baseline (Makin Tinggi Baik)', fontweight='bold')\n"
            "axes[1].legend(fontsize=8)\n\n"
            "# Panel 3: Faktor penentu risiko\n"
            "axes[2].barh(fi_rf['fitur'], fi_rf['bobot'], color=WARNA['gold'], edgecolor=WARNA['espresso'])\n"
            "axes[2].set_title('3. Faktor Penentu Risiko Stok & Basi', fontweight='bold')\n"
            "axes[2].set_xlabel('Bobot Pengaruh')\n\n"
            "plt.tight_layout()\n"
            "plt.show()"
        ),
    ]


def buat_dan_jalankan_semua_notebook() -> List[Path]:
    project_root = Path(__file__).resolve().parents[2]
    notebooks_dir = project_root / "ml_engine" / "notebooks"
    notebooks_dir.mkdir(parents=True, exist_ok=True)

    # Hapus notebook lama yang penamaannya sudah diganti
    for lama in (
        "01_eksplorasi_data_dummy.ipynb",
        "02_pilar1_demand_forecasting_xgboost.ipynb",
        "03_pilar2_risk_classification_random_forest.ipynb",
    ):
        p_lama = notebooks_dir / lama
        if p_lama.exists():
            p_lama.unlink()

    daftar_notebook = [
        ("00_flow_utama_sisa_bijak.ipynb", _build_nb_00_flow_utama()),
        ("01_eda_preprocessing_dan_fitur.ipynb", _build_nb_01_eda_preprocessing_fitur()),
        ("02_evaluasi_model_xgboost_dan_quantile.ipynb", _build_nb_02_evaluasi_regresi()),
        ("03_evaluasi_model_random_forest.ipynb", _build_nb_03_evaluasi_klasifikasi()),
    ]

    hasil: List[Path] = []
    for nama_file, cells in daftar_notebook:
        out = _simpan_dan_eksekusi_notebook(notebooks_dir, nama_file, cells)
        print(f"Berhasil dijalankan & disimpan: {out}")
        hasil.append(out)
    return hasil


if __name__ == "__main__":
    buat_dan_jalankan_semua_notebook()
