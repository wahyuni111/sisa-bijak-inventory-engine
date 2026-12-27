# SISA-BIJAK

**Platform Audit Sisa Pangan & Rekomendasi Pengadaan Bahan Baku Berbasis Sains Data untuk UMKM Kuliner**

---

## 1. Arsitektur Clean Code (3 Lapis Terpisah)

```text
e:\SISA BIJAK\
├── ml_engine/                             # [LAYER DATA SCIENCE & ML - PYTHON]
│   ├── data_generator/
│   │   └── culinary_simulator.py          # Generator data dummy realistis 365 hari (2 profil UMKM: Coffee Bar & Artisan Bakery)
│   ├── features/
│   │   └── feature_engineering.py         # Transformasi fitur lag, rolling, cyclical, & risk features
│   ├── models/
│   │   ├── demand_forecaster.py           # Pilar 1: XGBoost + Quantile P90 + Ridge benchmark
│   │   └── risk_classifier.py             # Pilar 2: Random Forest + Logistic Regression benchmark
│   ├── evaluation/
│   │   └── generate_eval_notebook.py      # Pembangkit & eksekutor Jupyter Notebook (.ipynb)
│   ├── notebooks/
│   │   ├── 01_eksplorasi_data_dummy.ipynb               # Eksplorasi data dummy & feature engineering
│   │   ├── 02_pilar1_demand_forecasting_xgboost.ipynb   # Evaluasi model regresi (XGBoost vs Ridge)
│   │   └── 03_pilar2_risk_classification_random_forest.ipynb # Evaluasi klasifikasi (RF vs LogReg)
│   ├── artifacts/                         # Model terlatih (.joblib), CSV histori, & evaluation_metrics.json
│   └── pipeline.py                        # Orchestrator training & evaluasi
│
├── backend/                               # [LAYER API & LOGIKA BISNIS - FASTAPI CLEAN ARCH]
│   ├── core/config.py                     # Pengaturan XAMPP MySQL + fallback SQLite lokal
│   ├── domain/
│   │   ├── entities.py                    # Pure domain dataclasses
│   │   ├── repositories.py                # Abstract repository interfaces
│   │   └── services.py                    # Reverse-BOM, Dynamic Safety Stock, & Audit Selisih Dapur
│   ├── application/use_cases.py           # Orkestrasi use cases aplikasi
│   ├── infrastructure/
│   │   ├── db/                            # SQLAlchemy ORM models, session manager, & dummy seeder
│   │   └── ml/ml_bridge.py                # Adapter pemanggil ml_engine
│   ├── api/                               # FastAPI routes, Pydantic schemas, & main entrypoint
│   └── .env.example                       # Contoh konfigurasi untuk XAMPP MySQL
│
├── database/
│   └── xampp_mysql.sql                    # Skema DDL MySQL/MariaDB siap import di phpMyAdmin XAMPP
│
└── frontend/                              # [LAYER UI - REACT + TYPESCRIPT + TAILWIND]
    └── src/                               # Murni UI + API Client (tanpa logika ML palsu di client)
```

---

## 2. Dua Pilar Ilmu Sains Data & Mesin Reverse-BOM

1. **Pilar 1 — Demand Forecasting (Supervised Regression)**
   - **Model Utama**: `XGBoost Regressor` + `GradientBoostingRegressor (Quantile P90)` untuk estimasi batas atas kebutuhan.
   - **Benchmark**: `Ridge Regression`.
   - **Fitur**: Encoding siklikal hari & bulan (`sin`/`cos`), akhir pekan, hari libur, tanggal gajian, curah hujan, suhu, status promo, serta fitur time-series causal (`sales_lag_1`, `sales_lag_7`, `rolling_mean_7d`, `rolling_std_7d`, `rolling_mean_30d`).
   - **Metrik Evaluasi**: 5-Fold `TimeSeriesSplit`, `MAE`, `RMSE`, `MAPE (%)`, `WAPE (%)`, `R²`, dan *Feature Importance*.

2. **Pilar 2 — Stock Risk & Spoilage Classification (Multi-Class Classification)**
   - **Kelas Target**: `CRITICAL_STOCKOUT`, `HEALTHY_RESTOCK`, `OVERSTOCK_HOLD`, `SPOILAGE_DANGER`.
   - **Model Utama**: `Random Forest Classifier` (`class_weight="balanced"`).
   - **Benchmark**: `Logistic Regression`.
   - **Metrik Evaluasi**: `Accuracy`, `Macro F1`, `Weighted F1`, `Macro Precision`, `Macro Recall`, `Confusion Matrix`, dan *Feature Importance*.

3. **Mesin Reverse-BOM & Audit Sisa Pangan (Domain Service)**
   - Menghitung kebutuhan bahan mentah dari prediksi menu, *Dynamic Safety Stock* dari selisih P90-P50, keputusan aksi (`BELI`, `HOLD`, `STOP RESTOCK`), serta audit selisih stok fisik opname terhadap pemakaian teoritis BOM (`NORMAL`, `WARNING_DRIFT`, `ANOMALY_LEAKAGE`).

---

## 3. Evaluasi Metrik via Jupyter Notebook (`.ipynb`)

Notebook dipisah menjadi **3 file terfokus** agar mudah dipelajari dan diperiksa per cell:
1. `ml_engine/notebooks/01_eksplorasi_data_dummy.ipynb` — Pembangkitan data 365 hari & feature engineering
2. `ml_engine/notebooks/02_pilar1_demand_forecasting_xgboost.ipynb` — Regresi XGBoost + Quantile P90 vs Ridge Regression
3. `ml_engine/notebooks/03_pilar2_risk_classification_random_forest.ipynb` — Klasifikasi Random Forest vs Logistic Regression + Confusion Matrix

Untuk men-generate dan menjalankan ulang seluruh sel di ketiga notebook:
```powershell
python -m ml_engine.evaluation.generate_eval_notebook
```

---

## 4. Menghubungkan ke Database XAMPP (MySQL / phpMyAdmin)

Aplikasi secara otomatis menghasilkan **data dummy 365 hari** (stok bahan, menu, BOM resep, histori penjualan, dan histori audit opname) agar langsung siap diuji meski belum memiliki mitra.

1. Nyalakan **Apache** dan **MySQL** pada **XAMPP Control Panel**.
2. Opsional: import `database/xampp_mysql.sql` lewat `http://localhost/phpmyadmin` (atau biarkan backend membuat database `sisa_bijak` secara otomatis).
3. Salin `backend/.env.example` menjadi `backend/.env` dan pastikan berisi:
   ```env
   DB_BACKEND=mysql
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=
   MYSQL_DATABASE=sisa_bijak
   ```
   *(Jika `DB_BACKEND=auto` dan XAMPP MySQL belum menyala, backend otomatis memakai SQLite lokal di `backend/data/sisa_bijak.db`.)*

---

## 5. Cara Menjalankan Lengkap di Terminal

Buka **2 terminal** dari folder `e:\SISA BIJAK`:

### Terminal 1 — Jalankan Backend API (FastAPI)
```powershell
cd "e:\SISA BIJAK"
uvicorn backend.api.main:app --reload --port 8000
```
API docs otomatis tersedia di `http://localhost:8000/docs`.

### Terminal 2 — Jalankan Frontend (React + Vite)
```powershell
cd "e:\SISA BIJAK\frontend"
npm run dev
```
Buka browser di **`http://localhost:3000`**.
