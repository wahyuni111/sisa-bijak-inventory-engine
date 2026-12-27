"""
Creates and executes `ml_engine/notebooks/evaluasi_model_sisa_bijak.ipynb`
so all evaluation metrics, tables, confusion matrices, and diagnostic charts
are embedded directly inside the Jupyter Notebook cell outputs.
"""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

import nbformat as nbf
from nbclient import NotebookClient

if sys.platform.startswith("win"):
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())


def create_and_execute_notebook() -> Path:
    project_root = Path(__file__).resolve().parents[2]
    notebooks_dir = project_root / "ml_engine" / "notebooks"
    notebooks_dir.mkdir(parents=True, exist_ok=True)
    notebook_path = notebooks_dir / "evaluasi_model_sisa_bijak.ipynb"

    nb = nbf.v4.new_notebook()
    cells = []

    cells.append(
        nbf.v4.new_markdown_cell(
            "# SISA-BIJAK: Evaluasi & Benchmarking Model Sains Data\n\n"
            "Notebook ini menyajikan evaluasi menyeluruh untuk **2 Pilar Model Machine Learning** "
            "yang menggerakkan platform **SISA-BIJAK**:\n\n"
            "1. **Pilar 1 — Demand Forecasting (Supervised Regression)**:\n"
            "   - Model Utama: **XGBoost Regressor** + **Quantile Regressor (P90)** untuk buffer ketidakpastian\n"
            "   - Pembanding (Benchmark): **Ridge Regression**\n"
            "   - Validasi: 5-Fold `TimeSeriesSplit` + Chronological Holdout Test Set (20% akhir)\n"
            "   - Metrik: `MAE`, `RMSE`, `MAPE (%)`, `WAPE (%)`, `R²`, dan *Feature Importance*\n\n"
            "2. **Pilar 2 — Stock Risk & Spoilage Classification (Multi-Class Classification)**:\n"
            "   - Kelas Target: `CRITICAL_STOCKOUT`, `HEALTHY_RESTOCK`, `OVERSTOCK_HOLD`, `SPOILAGE_DANGER`\n"
            "   - Model Utama: **Random Forest Classifier** (`class_weight='balanced'`)\n"
            "   - Pembanding (Benchmark): **Logistic Regression**\n"
            "   - Metrik: `Accuracy`, `Macro F1-Score`, `Weighted F1-Score`, `Precision`, `Recall`, *Confusion Matrix*, dan *Feature Importance*"
        )
    )

    cells.append(
        nbf.v4.new_code_cell(
            "import sys\n"
            "from pathlib import Path\n\n"
            "# Pastikan root proyek terbaca baik dijalankan dari root maupun folder notebooks\n"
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
            "from ml_engine.data_generator.culinary_simulator import generate_synthetic_dataset\n"
            "from ml_engine.models.demand_forecaster import DemandForecaster\n"
            "from ml_engine.models.risk_classifier import RiskClassifier\n"
            "from ml_engine.features.feature_engineering import build_demand_features, build_risk_features\n\n"
            "# Palet Organik Non-Hijau: Espresso, Terracotta, Culinary Gold, Cobalt, Crimson\n"
            "PALETTE = {\n"
            "    'espresso': '#1C1917',\n"
            "    'terracotta': '#C85A32',\n"
            "    'gold': '#D4AF37',\n"
            "    'cobalt': '#2563EB',\n"
            "    'crimson': '#9F1239',\n"
            "    'stone': '#78716C'\n"
            "}\n"
            "sns.set_theme(style='whitegrid')\n"
            "print('Project Root:', PROJECT_ROOT)"
        )
    )

    cells.append(
        nbf.v4.new_markdown_cell(
            "## 1. Eksplorasi Dataset Dummy (365 Hari Transaksi & Snapshot Inventaris)\n"
            "Karena belum menggunakan mitra fisik, dataset disimulasikan dengan pola dunia nyata "
            "(efek akhir pekan, hari libur, tanggal gajian, curah hujan, autokorelasi lag penjualan, dan siklus restok gudang)."
        )
    )

    cells.append(
        nbf.v4.new_code_cell(
            "sales_df, inventory_df, catalog = generate_synthetic_dataset(profile_id='ayam_geprek', n_days=365, seed=42)\n\n"
            "print(f'Profil Usaha    : {catalog.store_name}')\n"
            "print(f'Jumlah Hari     : {sales_df[\"date\"].nunique()} hari ({sales_df[\"date\"].min()} s/d {sales_df[\"date\"].max()})')\n"
            "print(f'Baris Sales POS : {len(sales_df):,} baris ({sales_df[\"menu_id\"].nunique()} menu)')\n"
            "print(f'Baris Inventaris: {len(inventory_df):,} baris ({inventory_df[\"ingredient_id\"].nunique()} bahan baku)\\n')\n\n"
            "print('--- 5 Baris Sampel Penjualan Harian ---')\n"
            "display(sales_df[['date', 'menu_name', 'portions_sold', 'rainfall_mm', 'is_weekend', 'is_holiday', 'promo_active']].head())\n\n"
            "print('\\n--- Distribusi Kelas Risiko Stok (Target Klasifikasi) ---')\n"
            "risk_counts = inventory_df['risk_class'].value_counts().rename_axis('risk_class').reset_index(name='jumlah_sampel')\n"
            "risk_counts['persentase_%'] = (risk_counts['jumlah_sampel'] / len(inventory_df) * 100).round(2)\n"
            "display(risk_counts)"
        )
    )

    cells.append(
        nbf.v4.new_markdown_cell(
            "## 2. Evaluasi Pilar 1: Demand Forecasting (XGBoost vs Ridge Regression)\n"
            "Pembagian data dilakukan secara **kronologis (80% awal untuk training, 20% terakhir untuk testing)** "
            "agar tidak terjadi *data leakage* masa depan, ditambah **5-Fold TimeSeriesSplit Cross-Validation**."
        )
    )

    cells.append(
        nbf.v4.new_code_cell(
            "forecaster = DemandForecaster()\n"
            "demand_report = forecaster.fit_and_evaluate(sales_df)\n\n"
            "print(f'Cutoff Holdout Date : {demand_report[\"cutoff_date\"]}')\n"
            "print(f'Train Rows / Test Rows: {demand_report[\"train_rows\"]} / {demand_report[\"test_rows\"]}\\n')\n\n"
            "print('=== 5-Fold TimeSeriesSplit CV (Training Window) ===')\n"
            "cv = demand_report['cv_5fold']\n"
            "print(f'XGBoost Mean MAE  : {cv[\"xgb_mean_mae\"]} ± {cv[\"xgb_std_mae\"]} porsi')\n"
            "print(f'XGBoost Mean RMSE : {cv[\"xgb_mean_rmse\"]} porsi')\n"
            "print(f'Ridge Baseline MAE: {cv[\"ridge_mean_mae\"]} porsi\\n')\n\n"
            "print('=== Perbandingan Performa Holdout Test Set ===')\n"
            "df_demand_metrics = pd.DataFrame(demand_report['models'])\n"
            "display(df_demand_metrics)\n\n"
            "print('\\n=== Residual Error Std per Menu (untuk Dynamic Safety Stock) ===')\n"
            "display(pd.DataFrame(list(demand_report['menu_error_std'].items()), columns=['menu_id', 'residual_std_porsi']))"
        )
    )

    cells.append(
        nbf.v4.new_code_cell(
            "holdout_df = pd.DataFrame(demand_report['holdout_daily_comparison'])\n"
            "fi_demand_df = pd.DataFrame(demand_report['feature_importance'])\n\n"
            "fig, axes = plt.subplots(1, 2, figsize=(15, 4.8))\n\n"
            "# Plot 1: Actual vs Predicted + P90 Band\n"
            "axes[0].plot(holdout_df['date'], holdout_df['actual'], marker='o', color=PALETTE['espresso'], linewidth=2.2, label='Aktual POS')\n"
            "axes[0].plot(holdout_df['date'], holdout_df['predicted'], marker='s', linestyle='--', color=PALETTE['terracotta'], linewidth=2.0, label='Prediksi XGBoost (P50)')\n"
            "axes[0].fill_between(holdout_df['date'], holdout_df['predicted'], holdout_df['predicted_p90'], color=PALETTE['gold'], alpha=0.28, label='Zona Buffer P90')\n"
            "axes[0].set_title('Holdout Test: Total Penjualan Aktual vs Prediksi XGBoost', fontweight='bold', fontsize=11)\n"
            "axes[0].set_ylabel('Total Porsi Harian')\n"
            "axes[0].tick_params(axis='x', rotation=45)\n"
            "axes[0].legend(frameon=True)\n\n"
            "# Plot 2: Feature Importance\n"
            "fi_sorted = fi_demand_df.sort_values('importance', ascending=True)\n"
            "axes[1].barh(fi_sorted['feature'], fi_sorted['importance'], color=PALETTE['gold'], edgecolor=PALETTE['espresso'])\n"
            "axes[1].set_title('Top 10 Feature Importance — XGBoost Regressor', fontweight='bold', fontsize=11)\n"
            "axes[1].set_xlabel('Importance Score')\n\n"
            "plt.tight_layout()\n"
            "plt.show()"
        )
    )

    cells.append(
        nbf.v4.new_markdown_cell(
            "## 3. Evaluasi Pilar 2: Klasifikasi Risiko Stok & Pembusukan (Random Forest vs Logistic Regression)\n"
            "Mengklasifikasikan kondisi setiap bahan baku ke dalam 4 kelas aksi: "
            "`CRITICAL_STOCKOUT`, `HEALTHY_RESTOCK`, `OVERSTOCK_HOLD`, dan `SPOILAGE_DANGER`."
        )
    )

    cells.append(
        nbf.v4.new_code_cell(
            "classifier = RiskClassifier()\n"
            "risk_report = classifier.fit_and_evaluate(inventory_df)\n\n"
            "print(f'Cutoff Holdout Date : {risk_report[\"cutoff_date\"]}')\n"
            "print(f'Train Rows / Test Rows: {risk_report[\"train_rows\"]} / {risk_report[\"test_rows\"]}\\n')\n\n"
            "print('=== Perbandingan Model Klasifikasi (Holdout Test Set) ===')\n"
            "display(pd.DataFrame(risk_report['models']))\n\n"
            "print('\\n=== Classification Report per Kelas (Random Forest Classifier) ===')\n"
            "per_class_df = pd.DataFrame(risk_report['per_class_report']).T\n"
            "display(per_class_df)"
        )
    )

    cells.append(
        nbf.v4.new_code_cell(
            "cm = np.array(risk_report['confusion_matrix'])\n"
            "labels = risk_report['labels']\n"
            "fi_risk_df = pd.DataFrame(risk_report['feature_importance']).sort_values('importance', ascending=True)\n\n"
            "fig, axes = plt.subplots(1, 2, figsize=(15, 5))\n\n"
            "# Confusion Matrix (Warm Terracotta/Gold Color Map, Non-Green)\n"
            "sns.heatmap(\n"
            "    cm, annot=True, fmt='d', cmap='YlOrBr',\n"
            "    xticklabels=labels, yticklabels=labels,\n"
            "    cbar=False, linewidths=0.8, linecolor='#E7E5E4', ax=axes[0]\n"
            ")\n"
            "axes[0].set_title('Confusion Matrix — Random Forest Classifier', fontweight='bold', fontsize=11)\n"
            "axes[0].set_xlabel('Predicted Class')\n"
            "axes[0].set_ylabel('Actual Class')\n"
            "axes[0].tick_params(axis='x', rotation=25)\n\n"
            "# Risk Feature Importance\n"
            "axes[1].barh(fi_risk_df['feature'], fi_risk_df['importance'], color=PALETTE['terracotta'], edgecolor=PALETTE['espresso'])\n"
            "axes[1].set_title('Feature Importance — Klasifikasi Risiko & Pembusukan', fontweight='bold', fontsize=11)\n"
            "axes[1].set_xlabel('Importance Score')\n\n"
            "plt.tight_layout()\n"
            "plt.show()"
        )
    )

    cells.append(
        nbf.v4.new_markdown_cell(
            "## 4. Uji Integrasi End-to-End: Prediksi + Klasifikasi + Reverse-BOM\n"
            "Menghubungkan output kedua model ML ke perhitungan `Reverse-BOM` dan `Dynamic Safety Stock` untuk esok hari."
        )
    )

    cells.append(
        nbf.v4.new_code_cell(
            "from datetime import date, timedelta\n"
            "from backend.domain.entities import IngredientEntity, MenuEntity, RecipeBOMEntity\n"
            "from backend.domain.services import ReverseBOMDomainService\n"
            "from ml_engine.features.feature_engineering import build_single_demand_feature_row, build_single_risk_feature_row\n"
            "from backend.domain.entities import MenuForecastEntity\n\n"
            "menus = [\n"
            "    MenuEntity(id=m['id'], store_id='sandbox', name=m['name'], category=m['category'], price=m['price'], base_demand=m['base_demand'])\n"
            "    for m in catalog.menus\n"
            "]\n"
            "ingredients = [\n"
            "    IngredientEntity(\n"
            "        id=i['id'], store_id='sandbox', name=i['name'], unit=i['unit'],\n"
            "        cost_per_unit=i['cost_per_unit'], safety_stock=i['safety_stock'],\n"
            "        current_stock=i['initial_stock'], shelf_life_days=i['shelf_life_days'],\n"
            "        lead_time_days=i['lead_time_days'], category=i['category']\n"
            "    )\n"
            "    for i in catalog.ingredients\n"
            "]\n"
            "boms = [\n"
            "    RecipeBOMEntity(id=idx+1, store_id='sandbox', menu_id=b['menu_id'], ingredient_id=b['ingredient_id'], quantity_per_portion=b['quantity_per_portion'])\n"
            "    for idx, b in enumerate(catalog.recipe_boms)\n"
            "]\n\n"
            "target_date = (date.today() + timedelta(days=1)).isoformat()\n"
            "recent_map = {mid: grp['portions_sold'].tail(35).tolist() for mid, grp in sales_df.groupby('menu_id')}\n\n"
            "forecasts = []\n"
            "for m in menus:\n"
            "    row = build_single_demand_feature_row(\n"
            "        menu_id=m.id, target_date=target_date, rainfall_mm=18.0, temperature_c=27.0,\n"
            "        is_holiday=False, promo_active=False, recent_sales=recent_map[m.id]\n"
            "    )\n"
            "    p = forecaster.predict(row, m.id)\n"
            "    forecasts.append(MenuForecastEntity(m.id, m.name, m.category, p['predicted_p50'], p['predicted_p90'], p['residual_std']))\n\n"
            "hist_3d = {m.id: float(np.mean(recent_map[m.id][-3:])) for m in menus}\n\n"
            "def risk_fn(feats):\n"
            "    r = build_single_risk_feature_row(**feats)\n"
            "    return classifier.predict(r)\n\n"
            "plans = ReverseBOMDomainService.calculate_procurement_plans(ingredients, boms, forecasts, hist_3d, risk_fn)\n"
            "summary_df = pd.DataFrame([{\n"
            "    'Bahan Baku': p.ingredient_name,\n"
            "    'Stok Saat Ini': f'{p.current_stock} {p.unit}',\n"
            "    'Forecast Gross': f'{p.gross_forecast_need} {p.unit}',\n"
            "    'Dynamic Safety': f'{p.dynamic_safety_stock} {p.unit}',\n"
            "    'Saran Belanja': f'{p.net_recommendation} {p.unit}',\n"
            "    'Kelas Risiko (ML)': p.risk_class,\n"
            "    'Keputusan': p.action_status\n"
            "} for p in plans])\n"
            "display(summary_df)"
        )
    )

    nb["cells"] = cells
    nb["metadata"] = {
        "kernelspec": {
            "display_name": "Python 3",
            "language": "python",
            "name": "python3",
        },
        "language_info": {
            "name": "python",
            "version": "3.14",
        },
    }

    with open(notebook_path, "w", encoding="utf-8") as f:
        nbf.write(nb, f)

    client = NotebookClient(nb, timeout=180, kernel_name="python3", resources={"metadata": {"path": str(notebooks_dir)}})
    client.execute()

    with open(notebook_path, "w", encoding="utf-8") as f:
        nbf.write(nb, f)

    return notebook_path


if __name__ == "__main__":
    out_path = create_and_execute_notebook()
    print(f"Executed notebook saved to: {out_path}")
