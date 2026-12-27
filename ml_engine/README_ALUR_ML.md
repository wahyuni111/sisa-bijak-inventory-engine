# Peta Presentasi & Alur Machine Learning — SISA-BIJAK

Dokumen singkat ini adalah contekan presentasi agar audiens langsung paham **di mana letak setiap proses ML**, **apa hasilnya**, dan **mana model utama vs pendukung**.

---

## 1. Diagram Alur Lengkap (Flow End-to-End)

```text
[TAHAP 1: DATA]
  simulator_data.py
  └─ Menghasilkan: `sales_df` (penjualan harian per menu) & `inventory_df` (stok bahan harian)
         │
         ▼
[TAHAP 2: EDA — Exploratory Data Analysis]
  eksplorasi_data.py
  └─ Mengecek data kosong/duplikat, pola ramai akhir pekan vs hari kerja,
     dan mengelompokkan bahan: Gampang Basi (<=5 hr), Semi-Perishable (6-21 hr), Awet (>21 hr)
         │
         ▼
[TAHAP 4: FEATURE ENGINEERING — Pembuatan Fitur Input]
  rekayasa_fitur.py
  ├─ Input `sales_df`     ──▶ Menghasilkan `X_reg` (16 fitur: menu, sin/cos waktu, hujan, promo,
  │                                          lag penjualan shift(1)) + target `y_reg` (porsi terjual)
  └─ Input `inventory_df` ──▶ Menghasilkan `X_cls` (7 fitur: days_of_supply, shelf_life_pressure,
                                             velocity, rasio aman, log biaya) + target `y_cls` (4 kelas risiko)
         │
         ▼
[TAHAP 3: PREPROCESSING]
  pemrosesan_data.py
  ├─ Membagi kronologis: 80% Data Latih (hari lama) vs 20% Data Uji (hari terbaru) -> bebas bocor masa depan!
  ├─ Mengubah nama menu jadi angka 0/1 (`OneHotEncoder`) & menyamakan skala angka (`StandardScaler`)
  └─ Simulasi noise timbangan ±4.5% pada uji klasifikasi agar model tangguh di dapur
         │
         ▼
[TAHAP 5: MODELING]
  ├─ MODEL UTAMA 1 (`model_utama_xgboost.py`)
  │    └─ XGBoost Regressor ──▶ Memprediksi porsi laku normal besok (P50)
  ├─ MODEL PENDUKUNG (`model_pendukung_quantile.py`)
  │    └─ Gradient Boosting Quantile (alpha=0.90) ──▶ Memprediksi batas atas saat toko ramai (P90)
  ├─ MODEL UTAMA 2 (`model_utama_random_forest.py`)
  │    └─ Random Forest Classifier (`balanced`) ──▶ Memprediksi 4 risiko bahan (`CRITICAL_STOCKOUT`,
  │                                                 `HEALTHY_RESTOCK`, `OVERSTOCK_HOLD`, `SPOILAGE_DANGER`)
  └─ MODEL PEMBANDING / BASELINE (`model_pembanding_baseline.py`)
       └─ Ridge Regression & Logistic Regression ──▶ Tolok ukur pembanding di Notebook Evaluasi
         │
         ▼
[TAHAP 6: EVALUASI METRIK & GRAFIK (.ipynb)]
  notebooks/
  ├─ 00_flow_utama_sisa_bijak.ipynb             -> Demo alur Step 1 -> 5 + prediksi esok hari
  ├─ 01_eda_preprocessing_dan_fitur.ipynb       -> Pembuktian EDA, Split Timeline, & Output Fitur
  ├─ 02_evaluasi_model_xgboost_dan_quantile.ipynb -> MAE, RMSE, MAPE, WAPE, R2, 5-Fold CV, P90 Coverage + 3 Grafik
  └─ 03_evaluasi_model_random_forest.ipynb      -> Accuracy, Macro F1, Precision/Recall, Confusion Matrix + 3 Grafik
```

---

## 2. Pemetaan Cepat untuk Tanya-Jawab Presentasi

| Pertanyaan | File Python (.py) | Notebook Presentasi (.ipynb) |
| :--- | :--- | :--- |
| **Dari mana datanya?** | `tahap_1_data/simulator_data.py` | `00_flow_utama_sisa_bijak.ipynb` |
| **Mana proses EDA-nya?** | `tahap_2_eda/eksplorasi_data.py` | `01_eda_preprocessing_dan_fitur.ipynb` |
| **Mana Preprocessing-nya?** | `tahap_3_preprocessing/pemrosesan_data.py` | `01_eda_preprocessing_dan_fitur.ipynb` |
| **Mana Feature Engineering & hasilnya?** | `tahap_4_feature_engineering/rekayasa_fitur.py` | `01_eda_preprocessing_dan_fitur.ipynb` |
| **Mana Model Utama?** | `model_utama_xgboost.py` & `model_utama_random_forest.py` | `02_...ipynb` & `03_...ipynb` |
| **Mana Model Pendukung & Baseline?** | `model_pendukung_quantile.py` & `model_pembanding_baseline.py` | `02_...ipynb` & `03_...ipynb` |
| **Mana Flow Utama ML?** | `flow_training.py` (dibungkus `pipeline.py`) | `00_flow_utama_sisa_bijak.ipynb` |
| **Bagaimana evaluasi metriknya?** | `tahap_6_evaluasi_notebooks/lihat_evaluasi_metrik.py` (untuk terminal `.py`) | `02_...ipynb` & `03_...ipynb` (dengan grafik) |
