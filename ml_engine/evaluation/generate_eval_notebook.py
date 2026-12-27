"""
Generates and executes 3 separate, beginner-friendly Jupyter Notebooks in `ml_engine/notebooks/`:
1. `01_eksplorasi_data_dummy.ipynb`                  - Dataset & Feature Engineering
2. `02_pilar1_demand_forecasting_xgboost.ipynb`      - Regression: XGBoost + Quantile vs Ridge
3. `03_pilar2_risk_classification_random_forest.ipynb` - Classification: Random Forest vs Logistic Regression
"""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path
from typing import List

import nbformat as nbf
from nbclient import NotebookClient

if sys.platform.startswith("win"):
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())


SETUP_CELL = (
    "import sys\n"
    "from pathlib import Path\n\n"
    "# Otomatis mendeteksi folder root proyek SISA-BIJAK\n"
    "cwd = Path.cwd().resolve()\n"
    "for candidate in [cwd, cwd.parent, cwd.parent.parent]:\n"
    "    if (candidate / 'ml_engine').exists():\n"
    "        if str(candidate) not in sys.path:\n"
    "            sys.path.insert(0, str(candidate))\n"
    "        PROJECT_ROOT = candidate\n"
    "        break\n\n"
    "import numpy as np\n"
    "import pandas as pd\n"
    "import matplotlib.pyplot as plt\n"
    "import seaborn as sns\n\n"
    "# Palet warna organik non-hijau\n"
    "PALETTE = {\n"
    "    'espresso': '#1C1917',\n"
    "    'terracotta': '#C85A32',\n"
    "    'gold': '#D4AF37',\n"
    "    'cobalt': '#2563EB',\n"
    "    'crimson': '#9F1239',\n"
    "}\n"
    "sns.set_theme(style='whitegrid')\n"
    "print('Root proyek aktif:', PROJECT_ROOT)"
)


def _write_and_execute_notebook(
    notebooks_dir: Path,
    filename: str,
    cells: List[nbf.NotebookNode],
) -> Path:
    path = notebooks_dir / filename
    nb = nbf.v4.new_notebook()
    nb["cells"] = cells
    nb["metadata"] = {
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python", "version": "3.14"},
    }

    with open(path, "w", encoding="utf-8") as f:
        nbf.write(nb, f)

    client = NotebookClient(
        nb,
        timeout=180,
        kernel_name="python3",
        resources={"metadata": {"path": str(notebooks_dir)}},
    )
    client.execute()

    with open(path, "w", encoding="utf-8") as f:
        nbf.write(nb, f)

    return path


def _build_notebook_1_data() -> List[nbf.NotebookNode]:
    return [
        nbf.v4.new_markdown_cell(
            "# 01 — Eksplorasi Data Dummy & Feature Engineering (SISA-BIJAK)\n\n"
            "Notebook ini membahas **bahan bakar utama** model ML kita:\n"
            "1. Bagaimana data transaksi penjualan & stok disimulasikan selama **365 hari** (karena belum ada mitra fisik).\n"
            "2. Apa saja **fitur (input)** yang diolah untuk:\n"
            "   - **Model 1 (Demand Forecasting)**: fitur kalender, cuaca, dan histori lag penjualan.\n"
            "   - **Model 2 (Risk Classification)**: fitur daya tahan stok & tekanan umur simpan bahan."
        ),
        nbf.v4.new_code_cell(
            SETUP_CELL
            + "\nfrom ml_engine.data_generator.culinary_simulator import generate_synthetic_dataset\n"
            "from ml_engine.features.feature_engineering import build_demand_features, build_risk_features"
        ),
        nbf.v4.new_markdown_cell(
            "## 1. Membuat & Melihat Data Dummy 365 Hari\n"
            "Simulator menghasilkan 2 tabel utama:\n"
            "- `sales_df`: catatan jumlah porsi terjual per menu setiap hari beserta cuaca & status libur.\n"
            "- `inventory_df`: kondisi stok sisa bahan baku per hari beserta label kelas risiko."
        ),
        nbf.v4.new_code_cell(
            "sales_df, inventory_df, catalog = generate_synthetic_dataset(profile_id='ayam_geprek', n_days=365, seed=42)\n\n"
            "print('Profil Usaha       :', catalog.store_name)\n"
            "print('Rentang Tanggal    :', sales_df['date'].min(), 's/d', sales_df['date'].max())\n"
            "print('Total Baris Sales  :', len(sales_df))\n"
            "print('Total Baris Stok   :', len(inventory_df))\n\n"
            "display(sales_df[['date', 'menu_name', 'portions_sold', 'rainfall_mm', 'temperature_c', 'is_weekend', 'promo_active']].head(6))"
        ),
        nbf.v4.new_markdown_cell(
            "## 2. Pembagian Kategori Bahan: Gampang Basi vs Awet\n"
            "Lihat kolom `shelf_life_days` (umur simpan dalam hari) yang membedakan bahan mudah busuk dan bahan kering/awet."
        ),
        nbf.v4.new_code_cell(
            "ing_summary = (\n"
            "    inventory_df[['ingredient_name', 'unit', 'cost_per_unit', 'shelf_life_days', 'safety_stock']]\n"
            "    .drop_duplicates()\n"
            "    .sort_values('shelf_life_days')\n"
            ")\n"
            "ing_summary['kategori_basi'] = np.where(\n"
            "    ing_summary['shelf_life_days'] <= 5, 'Gampang Basi (<=5 hr)',\n"
            "    np.where(ing_summary['shelf_life_days'] <= 21, 'Semi-Perishable (6-21 hr)', 'Awet / Kering (>21 hr)')\n"
            ")\n"
            "display(ing_summary)"
        ),
        nbf.v4.new_markdown_cell(
            "## 3. Hasil Feature Engineering (Input Siap Masuk ke Model ML)\n"
            "Semua lag penjualan dihitung dengan `shift(1)` (hanya memakai hari-hari sebelum hari target) agar tidak bocor data masa depan."
        ),
        nbf.v4.new_code_cell(
            "X_reg, y_reg, _ = build_demand_features(sales_df)\n"
            "X_cls, y_cls, _ = build_risk_features(inventory_df)\n\n"
            "print('Jumlah fitur Regresi (Forecast)  :', X_reg.shape[1], '->', list(X_reg.columns))\n"
            "print('Jumlah fitur Klasifikasi (Risiko):', X_cls.shape[1], '->', list(X_cls.columns))\n\n"
            "fig, axes = plt.subplots(1, 2, figsize=(14, 4.2))\n"
            "daily_total = sales_df.groupby('date')['portions_sold'].sum().tail(30)\n"
            "axes[0].plot(daily_total.index, daily_total.values, color=PALETTE['terracotta'], marker='o', linewidth=2)\n"
            "axes[0].set_title('Pola Penjualan Total 30 Hari Terakhir', fontweight='bold')\n"
            "axes[0].tick_params(axis='x', rotation=45)\n\n"
            "risk_counts = y_cls.value_counts()\n"
            "axes[1].bar(risk_counts.index, risk_counts.values, color=[PALETTE['crimson'], PALETTE['cobalt'], PALETTE['gold'], PALETTE['terracotta']])\n"
            "axes[1].set_title('Distribusi 4 Kelas Risiko Stok', fontweight='bold')\n"
            "axes[1].tick_params(axis='x', rotation=15)\n"
            "plt.tight_layout()\n"
            "plt.show()"
        ),
    ]


def _build_notebook_2_forecasting() -> List[nbf.NotebookNode]:
    return [
        nbf.v4.new_markdown_cell(
            "# 02 — Pilar 1: Demand Forecasting (Model Regresi)\n\n"
            "**Pertanyaan yang dijawab model ini:**\n"
            "> *Berapa porsi setiap menu yang diprediksi terjual besok, dan berapa batas aman atasnya jika tiba-tiba ramai?*\n\n"
            "**Algoritma yang dipakai:**\n"
            "1. **XGBoost Regressor** *(Model Utama)* — algoritma *Gradient Boosted Decision Trees* yang mampu menangkap pola non-linear antara hari libur, akhir pekan, hujan, dan tren penjualan 7 hari terakhir.\n"
            "2. **Gradient Boosting Quantile Regressor (P90)** — memprediksi batas atas skenario ramai (persentil ke-90) untuk menghitung **Dynamic Safety Stock**.\n"
            "3. **Ridge Regression** *(Pembanding / Baseline)* — regresi linear dengan regularisasi L2 untuk membuktikan bahwa XGBoost benar-benar lebih akurat daripada model linear biasa.\n\n"
            "**Cara baca metrik:**\n"
            "- **MAE**: rata-rata meleset berapa porsi (makin kecil makin bagus).\n"
            "- **RMSE**: penalti kesalahan besar dalam satuan porsi (makin kecil makin bagus).\n"
            "- **MAPE / WAPE (%)**: persentase meleset (di bawah 10% tergolong sangat akurat untuk kuliner).\n"
            "- **R²**: seberapa baik model menjelaskan variasi penjualan (mendekati `1.0` makin baik)."
        ),
        nbf.v4.new_code_cell(
            SETUP_CELL
            + "\nfrom ml_engine.data_generator.culinary_simulator import generate_synthetic_dataset\n"
            "from ml_engine.models.demand_forecaster import DemandForecaster"
        ),
        nbf.v4.new_markdown_cell("## 1. Training & Validasi Kronologis (`TimeSeriesSplit` + 20% Holdout Test)"),
        nbf.v4.new_code_cell(
            "sales_df, _, _ = generate_synthetic_dataset(profile_id='ayam_geprek', n_days=365, seed=42)\n"
            "forecaster = DemandForecaster()\n"
            "report = forecaster.fit_and_evaluate(sales_df)\n\n"
            "print(f'Tanggal Cutoff Uji : {report[\"cutoff_date\"]}')\n"
            "print(f'Data Train / Test  : {report[\"train_rows\"]} / {report[\"test_rows\"]} baris\\n')\n"
            "print('=== Rata-rata 5-Fold TimeSeriesSplit CV ===')\n"
            "print(report['cv_5fold'])\n\n"
            "print('\\n=== Perbandingan Performa Model di Data Test (Holdout) ===')\n"
            "display(pd.DataFrame(report['models']))"
        ),
        nbf.v4.new_markdown_cell("## 2. Grafik Prediksi vs Penjualan Asli & Fitur Paling Berpengaruh"),
        nbf.v4.new_code_cell(
            "holdout_df = pd.DataFrame(report['holdout_daily_comparison'])\n"
            "fi_df = pd.DataFrame(report['feature_importance']).sort_values('importance', ascending=True)\n\n"
            "fig, axes = plt.subplots(1, 2, figsize=(15, 4.8))\n\n"
            "axes[0].plot(holdout_df['date'], holdout_df['actual'], marker='o', color=PALETTE['espresso'], linewidth=2.2, label='Aktual POS')\n"
            "axes[0].plot(holdout_df['date'], holdout_df['predicted'], marker='s', linestyle='--', color=PALETTE['terracotta'], linewidth=2, label='Prediksi XGBoost (P50)')\n"
            "axes[0].fill_between(holdout_df['date'], holdout_df['predicted'], holdout_df['predicted_p90'], color=PALETTE['gold'], alpha=0.28, label='Zona Buffer P90')\n"
            "axes[0].set_title('Aktual vs Prediksi XGBoost (21 Hari Uji Terakhir)', fontweight='bold')\n"
            "axes[0].set_ylabel('Total Porsi / Hari')\n"
            "axes[0].tick_params(axis='x', rotation=45)\n"
            "axes[0].legend()\n\n"
            "axes[1].barh(fi_df['feature'], fi_df['importance'], color=PALETTE['gold'], edgecolor=PALETTE['espresso'])\n"
            "axes[1].set_title('Top 10 Fitur Terpenting — XGBoost Regressor', fontweight='bold')\n"
            "axes[1].set_xlabel('Bobot Pengaruh (Feature Importance)')\n\n"
            "plt.tight_layout()\n"
            "plt.show()"
        ),
        nbf.v4.new_markdown_cell("## 3. Error Standar per Menu (Dipakai Backend untuk Dynamic Safety Stock)"),
        nbf.v4.new_code_cell(
            "err_df = pd.DataFrame(list(report['menu_error_std'].items()), columns=['menu_id', 'residual_std_porsi'])\n"
            "display(err_df)"
        ),
    ]


def _build_notebook_3_classification() -> List[nbf.NotebookNode]:
    return [
        nbf.v4.new_markdown_cell(
            "# 03 — Pilar 2: Klasifikasi Risiko Stok & Pembusukan\n\n"
            "**Pertanyaan yang dijawab model ini:**\n"
            "> *Dari stok yang ada di gudang hari ini, bahan mana yang darurat habis, normal dibeli, cukup ditahan, atau terancam basi/dead-stock?*\n\n"
            "**4 Kelas Target:**\n"
            "- `CRITICAL_STOCKOUT` — stok kritis, hampir habis (< 1 hari / di bawah batas aman).\n"
            "- `HEALTHY_RESTOCK` — perputaran sehat, beli sesuai hitungan bersih Reverse-BOM.\n"
            "- `OVERSTOCK_HOLD` — stok berlebih (umumnya bahan awet), tahan belanja dulu.\n"
            "- `SPOILAGE_DANGER` — stok menumpuk + umur simpan pendek / tren turun (**STOP RESTOCK + Promo Penyaluran**).\n\n"
            "**Algoritma yang dipakai:**\n"
            "1. **Random Forest Classifier** (`class_weight='balanced'`) *(Model Utama)*.\n"
            "2. **Logistic Regression** *(Pembanding / Baseline Linear)*.\n\n"
            "**Cara baca metrik:**\n"
            "- **Accuracy**: persentase tebakan benar keseluruhan.\n"
            "- **Macro F1-Score**: rata-rata ketepatan seimbang di semua kelas (penting karena jumlah kelas `SPOILAGE_DANGER` lebih sedikit dari `CRITICAL_STOCKOUT`).\n"
            "- **Recall**: seberapa banyak kasus berbahaya yang berhasil tertangkap (jangan sampai bahan mau basi lolos tidak terdeteksi!)."
        ),
        nbf.v4.new_code_cell(
            SETUP_CELL
            + "\nfrom ml_engine.data_generator.culinary_simulator import generate_synthetic_dataset\n"
            "from ml_engine.models.risk_classifier import RiskClassifier"
        ),
        nbf.v4.new_markdown_cell("## 1. Training & Evaluasi Holdout Test Set"),
        nbf.v4.new_code_cell(
            "_, inventory_df, _ = generate_synthetic_dataset(profile_id='ayam_geprek', n_days=365, seed=42)\n"
            "classifier = RiskClassifier()\n"
            "report = classifier.fit_and_evaluate(inventory_df)\n\n"
            "print(f'Tanggal Cutoff Uji : {report[\"cutoff_date\"]}')\n"
            "print(f'Data Train / Test  : {report[\"train_rows\"]} / {report[\"test_rows\"]} baris\\n')\n\n"
            "print('=== Perbandingan Model Klasifikasi ===')\n"
            "display(pd.DataFrame(report['models']))\n\n"
            "print('\\n=== Detail Precision, Recall, & F1 per Kelas (Random Forest) ===')\n"
            "display(pd.DataFrame(report['per_class_report']).T)"
        ),
        nbf.v4.new_markdown_cell("## 2. Confusion Matrix & Fitur Penentu Risiko"),
        nbf.v4.new_code_cell(
            "cm = np.array(report['confusion_matrix'])\n"
            "labels = report['labels']\n"
            "fi_df = pd.DataFrame(report['feature_importance']).sort_values('importance', ascending=True)\n\n"
            "fig, axes = plt.subplots(1, 2, figsize=(15, 5))\n\n"
            "sns.heatmap(\n"
            "    cm, annot=True, fmt='d', cmap='YlOrBr',\n"
            "    xticklabels=labels, yticklabels=labels,\n"
            "    cbar=False, linewidths=0.8, linecolor='#E7E5E4', ax=axes[0]\n"
            ")\n"
            "axes[0].set_title('Confusion Matrix — Random Forest Classifier', fontweight='bold')\n"
            "axes[0].set_xlabel('Prediksi Model')\n"
            "axes[0].set_ylabel('Label Asli')\n"
            "axes[0].tick_params(axis='x', rotation=25)\n\n"
            "axes[1].barh(fi_df['feature'], fi_df['importance'], color=PALETTE['terracotta'], edgecolor=PALETTE['espresso'])\n"
            "axes[1].set_title('Faktor Penentu Risiko Stok & Pembusukan', fontweight='bold')\n"
            "axes[1].set_xlabel('Feature Importance Score')\n\n"
            "plt.tight_layout()\n"
            "plt.show()"
        ),
    ]


def create_and_execute_all_notebooks() -> List[Path]:
    project_root = Path(__file__).resolve().parents[2]
    notebooks_dir = project_root / "ml_engine" / "notebooks"
    notebooks_dir.mkdir(parents=True, exist_ok=True)

    # Remove old monolithic notebook if present
    old_nb = notebooks_dir / "evaluasi_model_sisa_bijak.ipynb"
    if old_nb.exists():
        old_nb.unlink()

    specs = [
        ("01_eksplorasi_data_dummy.ipynb", _build_notebook_1_data()),
        ("02_pilar1_demand_forecasting_xgboost.ipynb", _build_notebook_2_forecasting()),
        ("03_pilar2_risk_classification_random_forest.ipynb", _build_notebook_3_classification()),
    ]

    generated: List[Path] = []
    for fname, cells in specs:
        out_path = _write_and_execute_notebook(notebooks_dir, fname, cells)
        print(f"Executed notebook saved: {out_path}")
        generated.append(out_path)

    return generated


if __name__ == "__main__":
    create_and_execute_all_notebooks()
