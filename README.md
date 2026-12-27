# SISA-BIJAK — Smart Inventory & Food Waste Audit Platform

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18%20+%20TypeScript-61DAFB?logo=react&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![XGBoost](https://img.shields.io/badge/ML-XGBoost%20%2B%20Random%20Forest-C85A32)
![Vercel](https://img.shields.io/badge/Deploy-Vercel%20Ready-000000?logo=vercel&logoColor=white)

**Platform Analitik Prediktif, Audit Sisa Bahan, & Rekomendasi Pengadaan Bahan Baku Berbasis Sains Data untuk UMKM Kuliner Modern (Coffee Shop & Artisan Bakery).**

---

## Daftar Isi

1. [Tentang Proyek](#1-tentang-proyek)
2. [Fitur Utama Aplikasi](#2-fitur-utama-aplikasi)
3. [Profil Simulasi Bisnis Bawaan](#3-profil-simulasi-bisnis-bawaan)
4. [Dua Pilar Machine Learning & Evaluasi Metrik](#4-dua-pilar-machine-learning--evaluasi-metrik)
5. [Arsitektur & Struktur Proyek](#5-arsitektur--struktur-proyek)
6. [Daftar Endpoint REST API](#6-daftar-endpoint-rest-api)
7. [Cara Instalasi & Menjalankan Lokal (Windows & macOS)](#7-cara-instalasi--menjalankan-lokal-windows--macos)
8. [Konfigurasi Database (SQLite Otomatis / XAMPP MySQL)](#8-konfigurasi-database-sqlite-otomatis--xampp-mysql)
9. [Jupyter Notebook Evaluasi & Verifikasi](#9-jupyter-notebook-evaluasi--verifikasi)
10. [Deployment Full-Stack (Vercel)](#10-deployment-full-stack-vercel)
11. [Tech Stack](#11-tech-stack)

---

## 1. Tentang Proyek

UMKM kuliner modern seperti **Coffee Shop / Beverage Bar** dan **Artisan Bakery / Pastry** memiliki karakteristik resep yang wajib ditakar presisi (gram/ml/liter) dan banyak menggunakan bahan *perishable* bernilai tinggi (*fresh milk*, *oat milk*, *whipping cream*, *cream cheese*, *unsalted butter*). Pembelian bahan baku berbasis intuisi sering menimbulkan dua kerugian besar:

- **Overstock & Food Waste:** Bahan cepat basi menumpuk, kedaluwarsa, dan membekukan modal kerja.
- **Stockout & Hilangnya Omzet:** Kehabisan bahan saat akhir pekan, hari libur, tanggal gajian, atau perubahan cuaca.

**SISA-BIJAK** menyelesaikan masalah tersebut dengan menggabungkan **2 Pilar Machine Learning** (`XGBoost Regressor` + `Random Forest Classifier`) dan **Mesin Reverse-BOM** (*Bill of Materials*) untuk menghitung kebutuhan belanja bersih harian, mendeteksi kebocoran dapur (*shrinkage*), serta menyusun strategi promo penyelamatan stok berlebih (*Overstock Salvage Optimizer*).

---

## 2. Fitur Utama Aplikasi

| Halaman / Modul | Deskripsi Fitur |
| :--- | :--- |
| **Landing Page** | Halaman perkenalan produk dengan animasi ringan sebelum masuk ke ruang kerja operasional. |
| **Ringkasan (Command Center)** | Kartu KPI utama (penghematan modal, estimasi belanja, proyeksi omzet, indeks cegah *food waste*), kontrol simulasi **Skala Waktu (`3 Hari`, `1 Minggu`, `1 Bulan`)** + cuaca/libur/promo, **Grafik Perkiraan Kebutuhan Harian** dinamis (P50 & batas ramai P90), serta perkiraan terjual per menu. |
| **Tren & Analisis** | Analisis performa bisnis berdasarkan skala waktu: **Tren Menu** (terlaris vs sepi peminat), **Tren Stok & Pemakaian**, **Bahan Tak Perlu Beli** (*tied-up capital*), dan **Tren Kebocoran Uang** akibat selisih dapur. |
| **Daftar Belanja & Resep BOM** | Rekomendasi pengadaan otomatis berstatus **`BELI`**, **`HOLD`**, atau **`STOP RESTOCK`**, dilengkapi **Overstock Salvage Optimizer** (rekomendasi menu & diskon promo aman margin ≥ 15% di atas HPP untuk menghabiskan stok berlebih) serta **Modal Pengaturan Takaran Resep (BOM)** per menu. |
| **Simulasi & Edit Penjualan Harian** | Pengganti kasir POS untuk mencatat atau mengedit jumlah porsi terjual **hari ini** maupun **riwayat 7–30 hari sebelumnya**. Tanggal **besok ke depan terkunci** (masih prediksi AI). Perubahan otomatis menghitung selisih (*delta*) dan menyesuaikan stok gudang serta grafik tren secara real-time. |
| **Input Stok & Bahan (Hybrid Opname)** | Form *stock opname* cepat yang membedakan bahan cepat basi (**Wajib Timbang Harian**) dan bahan kering/awet (**Auto-POS Mingguan**), audit selisih stok (`NORMAL`, `WARNING_DRIFT`, `ANOMALY_LEAKAGE`), serta tambah/edit bahan baku lengkap dengan konversi satuan otomatis (`kg ↔ gram`, `liter ↔ ml`). |
| **Multi-Profil & Panduan Interaktif** | Ganti profil usaha langsung dari dropdown header (*Kedai Kopi* ↔ *Artisan Bakery*) dan modal panduan langkah demi langkah. |

---

## 3. Profil Simulasi Bisnis Bawaan

Aplikasi otomatis menghasilkan data historis realistis selama **365 hari** sehingga langsung siap diuji tanpa perlu data mitra fisik:

### 1. `coffee_bar` (Default) — *Kedai Kopi & Beverage Bar — Cabang Kota*
- **5 Menu:** Es Kopi Susu Gula Aren, Hot Caffe Latte, Iced Oat Matcha Latte, Caramel Cream Macchiato, Signature Belgian Chocolate *(sensitif terhadap hujan, suhu udara, akhir pekan, gajian, dan promo)*.
- **8 Bahan Baku:** Susu Fresh Milk Pasteurisasi (4 hr), Dairy Whipping Cream Cair (5 hr), Oat Milk Barista Edition (7 hr), Sirup Gula Aren Organik (30 hr), Biji Kopi Arabica Espresso Blend (45 hr), Bubuk Matcha Ceremonial Grade (60 hr), Sirup Salted Caramel (90 hr), Dark Cocoa Powder 22% (90 hr).

### 2. `artisan_bakery` — *Artisan Bakery & Pastry — Cabang Pusat*
- **5 Menu:** Classic French Butter Croissant, Pain au Chocolat Couverture, Basque Burnt Cheesecake (Slice), Artisan Brioche Milk Loaf, Dark Choco Cream Bomboloni.
- **8 Bahan Baku:** Heavy Whipping Cream 35% (5 hr), Cream Cheese Block Premium (7 hr), Telur Ayam Omega Segar (10 hr), Unsalted Butter Laminating (14 hr), Ragi Instan & Bread Improver (60 hr), Tepung Terigu Protein Tinggi (90 hr), Dark Chocolate Couverture 54% (90 hr), Gula Kastor Halus (120 hr).

---

## 4. Dua Pilar Machine Learning & Evaluasi Metrik

### Pilar 1 — Demand Forecasting (*Supervised Regression*)
- **Model Utama:** `XGBoost Regressor` (P50) + `GradientBoostingRegressor (Quantile alpha=0.90)` untuk menghitung *Dynamic Safety Stock*.
- **Benchmark:** `Ridge Regression`.
- **Fitur:** Encoding siklikal hari & bulan (`sin`/`cos`), `is_weekend`, `is_holiday`, `is_payday`, `rainfall_mm`, `temperature_c`, `promo_active`, serta fitur *time-series causal* (`sales_lag_1`, `sales_lag_7`, `rolling_mean_7d`, `rolling_std_7d`, `rolling_mean_30d`).
- **Validasi:** Chronological 80/20 split + 5-Fold `TimeSeriesSplit`.

| Model Regresi (`coffee_bar`, 365 hari) | MAE (Porsi) | RMSE (Porsi) | MAPE (%) | WAPE (%) | R² Score |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **XGBoost Regressor (Utama)** | 5.141 | **7.107** | **8.47%** | 8.85% | **0.9244** |
| Ridge Regression (Baseline) | 5.109 | 7.207 | 8.85% | 8.79% | 0.9222 |

### Pilar 2 — Stock Risk & Spoilage Classification (*Multi-Class Classification*)
- **Model Utama:** `Random Forest Classifier` (`class_weight="balanced"`).
- **Benchmark:** `Logistic Regression`.
- **4 Kelas Target:** `CRITICAL_STOCKOUT`, `HEALTHY_RESTOCK`, `OVERSTOCK_HOLD`, `SPOILAGE_DANGER`.

| Model Klasifikasi (`coffee_bar`, 365 hari) | Accuracy | Macro F1 | Weighted F1 | Macro Recall |
| :--- | :---: | :---: | :---: | :---: |
| **Random Forest Classifier (Utama)** | **97.77%** | **95.15%** | **97.80%** | **98.47%** |
| Logistic Regression (Baseline) | 95.03% | 93.15% | 95.11% | 97.12% |

---

## 5. Arsitektur & Struktur Proyek

Proyek dibangun dengan **Clean Architecture** yang memisahkan 3 lapisan utama (*ML Engine*, *Backend API*, dan *Frontend UI*):

```text
sisa-bijak-inventory-engine/
├── api/
│   └── index.py                           # Entrypoint Serverless FastAPI untuk Vercel
│
├── ml_engine/                             # [LAYER DATA SCIENCE & ML - PYTHON]
│   ├── README_ALUR_ML.md                  # Peta alur presentasi ML (Step 1 s/d Step 6)
│   ├── flow_training.py                   # Alur utama training ML dari awal hingga simpan model (.joblib)
│   ├── pipeline.py                        # Entrypoint CLI (`python -m ml_engine.pipeline`)
│   ├── tahap_1_data/
│   │   └── simulator_data.py              # [Step 1] Generator data dummy 365 hari (Bakery & Coffee Bar)
│   ├── tahap_2_eda/
│   │   └── eksplorasi_data.py             # [Step 2] EDA: cek kualitas data, pola menu, & kategori basi
│   ├── tahap_3_preprocessing/
│   │   └── pemrosesan_data.py             # [Step 3] Preprocessing: split waktu 80/20, OneHot, & Scaling
│   ├── tahap_4_feature_engineering/
│   │   └── rekayasa_fitur.py              # [Step 4] Feature Engineering: lag/rolling & rasio -> (X, y)
│   ├── tahap_5_models/
│   │   ├── model_utama_xgboost.py         # [Model Utama 1] XGBoost Regressor (prediksi porsi normal P50)
│   │   ├── model_pendukung_quantile.py    # [Model Pendukung] Quantile Regressor P90 (batas atas ramai)
│   │   ├── model_utama_random_forest.py   # [Model Utama 2] Random Forest Classifier (4 kelas risiko stok)
│   │   ├── model_pembanding_baseline.py   # [Baseline Pembanding] Ridge Regression & Logistic Regression
│   │   └── bundel_prediksi.py             # Bundel model produksi siap pakai untuk Backend
│   ├── tahap_6_evaluasi_notebooks/
│   │   ├── buat_semua_notebook.py         # Pembangkit & eksekutor otomatis 4 Notebook (.ipynb)
│   │   └── lihat_evaluasi_metrik.py       # Ringkasan evaluasi metrik langsung via terminal (.py)
│   ├── notebooks/                         # [KHUSUS EVALUASI METRIK & GRAFIK PER CELL]
│   │   ├── 00_flow_utama_sisa_bijak.ipynb             # Alur lengkap Step 1 -> 5 + demo prediksi besok
│   │   ├── 01_eda_preprocessing_dan_fitur.ipynb       # EDA, split timeline 80/20 & output fitur
│   │   ├── 02_evaluasi_model_xgboost_dan_quantile.ipynb # Metrik & grafik XGBoost + Quantile P90 vs Ridge
│   │   └── 03_evaluasi_model_random_forest.ipynb      # Metrik & grafik Random Forest vs Logistic Regression
│   └── artifacts/                         # Model terlatih (.joblib), CSV histori, & ringkasan JSON
│
├── backend/                               # [LAYER API & LOGIKA BISNIS - FASTAPI CLEAN ARCH]
│   ├── core/config.py                     # Konfigurasi DB (auto MySQL XAMPP -> fallback SQLite)
│   ├── domain/
│   │   ├── entities.py                    # Pure domain dataclasses
│   │   ├── repositories.py                # Abstract repository interfaces
│   │   └── services.py                    # Reverse-BOM, Dynamic Safety Stock, Salvage Optimizer, Audit & Tren
│   ├── application/use_cases.py           # Orkestrasi use cases aplikasi
│   ├── infrastructure/
│   │   ├── db/                            # SQLAlchemy ORM models, session manager, repository & seeder
│   │   └── ml/ml_bridge.py                # Adapter pemanggil ml_engine
│   ├── api/                               # FastAPI routes, Pydantic schemas, & main entrypoint
│   ├── verify_api.py                      # Skrip verifikasi end-to-end backend
│   └── .env.example                       # Contoh konfigurasi environment backend
│
├── database/
│   └── xampp_mysql.sql                    # Skema DDL MySQL/MariaDB siap import di phpMyAdmin XAMPP
│
├── frontend/                              # [LAYER UI - REACT + TYPESCRIPT + TAILWIND + VITE]
│   ├── src/
│   │   ├── api/sisaBijakApi.ts            # Typed REST API Client
│   │   ├── types/api.ts                   # TypeScript DTO interfaces
│   │   └── components/
│   │       ├── landing/                   # Landing Page
│   │       ├── layout/                    # Sticky Header, Store Switcher, Logo
│   │       ├── dashboard/                 # KPI Cards, Simulation Controls, Forecast Chart, Salvage, Procurement
│   │       ├── trends/                    # Tren Menu, Stok, Overstock, & Kebocoran Uang
│   │       ├── sales/                     # Simulasi & Edit Penjualan Harian (7/30 hari + kunci besok)
│   │       ├── kitchen/                   # Hybrid Stock Opname & Master Bahan Baku
│   │       └── modal/                     # Modal Resep BOM & Modal Panduan
│   ├── package.json
│   └── vite.config.ts                     # Proxy /api -> http://127.0.0.1:8000
│
├── requirements.txt                       # Dependensi produksi Python (Linux pakai xgboost-cpu)
├── requirements-notebooks.txt             # Dependensi tambahan khusus eksekusi Jupyter Notebook
├── vercel.json                            # Konfigurasi full-stack deployment Vercel
├── .python-version                        # Pin Python 3.12
└── .gitignore
```

---

## 6. Daftar Endpoint REST API

Dokumentasi interaktif Swagger UI tersedia otomatis di **`http://localhost:8000/docs`**.

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Cek status server, koneksi database aktif (MySQL/SQLite), dan status model ML. |
| `GET` | `/api/dashboard?horizon_days=7` | Mengambil seluruh state dashboard (KPI, forecast, grafik tren `3`/`7`/`30` hari, rekomendasi belanja, opname). |
| `POST` | `/api/forecast/simulate` | Simulasi *What-If* (tanggal target, curah hujan, suhu, hari libur, promo, skala hari). |
| `GET` | `/api/sales/history?days=30` | Mengambil riwayat penjualan harian yang dapat diedit (hingga hari ini, maksimal 30 hari ke belakang). |
| `POST` | `/api/sales/simulate-submit` | Menyimpan/mengedit penjualan harian (menolak tanggal masa depan) dan menyesuaikan stok gudang berdasarkan selisih (*delta*). |
| `POST` | `/api/opname/submit` | Mengirim hasil *stock opname* fisik, menghitung selisih teoritis BOM, & mendeteksi anomali kebocoran. |
| `POST` | `/api/ingredients` | Menambahkan bahan baku baru ke gudang. |
| `PUT` | `/api/ingredients/{ingredient_id}` | Mengubah detail/stok bahan baku (mendukung konversi satuan `kg↔gram`, `liter↔ml`). |
| `PUT` | `/api/bom/{bom_id}` | Mengubah takaran gramasi resep per porsi menu. |
| `GET` | `/api/ml-lab/metrics` | Mengambil laporan lengkap metrik evaluasi kedua model ML. |
| `GET` | `/api/sandbox/profiles` | Melihat daftar profil bisnis simulasi (`coffee_bar`, `artisan_bakery`). |
| `POST` | `/api/sandbox/profile` | Berpindah profil usaha, generate data dummy baru, dan latih ulang kedua model ML. |
| `POST` | `/api/sandbox/upload-sales` | Unggah CSV penjualan kustom (`date, menu_id, portions_sold`) untuk melatih ulang model ML. |

---

## 7. Cara Instalasi & Menjalankan Lokal (Windows & macOS)

### Prasyarat
- **Python 3.10+** (disarankan **Python 3.12** sesuai `.python-version`)
- **Node.js 18+** & **npm**
- *(Khusus macOS Apple Silicon / Intel)*: **Homebrew** untuk menginstal `libomp` (dibutuhkan oleh `xgboost`).

---

### A. Menjalankan di **Windows (PowerShell)**

**Terminal 1 — Backend API (FastAPI):**
```powershell
git clone https://github.com/wahyuni111/sisa-bijak-inventory-engine.git
cd sisa-bijak-inventory-engine

python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

uvicorn backend.api.main:app --reload --port 8000
```

**Terminal 2 — Frontend (React + Vite):**
```powershell
cd sisa-bijak-inventory-engine\frontend
npm install
npm run dev
```

---

### B. Menjalankan di **macOS (zsh)**

**Terminal 1 — Backend API (FastAPI):**
```zsh
git clone https://github.com/wahyuni111/sisa-bijak-inventory-engine.git
cd sisa-bijak-inventory-engine

brew install python@3.12 libomp
/opt/homebrew/bin/python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

uvicorn backend.api.main:app --reload --port 8000
```

**Terminal 2 — Frontend (React + Vite):**
```zsh
cd sisa-bijak-inventory-engine/frontend
npm install
npm run dev
```

> **Akses Aplikasi:**
> - **Frontend Web App:** `http://localhost:3000`
> - **Backend API Docs (Swagger):** `http://localhost:8000/docs`
>
> *Catatan: Pada saat pertama kali `uvicorn` dijalankan, backend otomatis membuat database lokal (`backend/data/sisa_bijak.db`), men-seed data 365 hari, dan melatih model ML (`*.joblib`) jika belum tersedia.*

---

## 8. Konfigurasi Database (SQLite Otomatis / XAMPP MySQL)

Secara default (`DB_BACKEND=auto`), backend akan mencoba terhubung ke **XAMPP MySQL** terlebih dahulu; jika XAMPP tidak menyala, backend **otomatis fallback ke SQLite lokal** di `backend/data/sisa_bijak.db` tanpa perlu konfigurasi apa pun.

Jika ingin menghubungkan secara eksplisit ke **XAMPP MySQL / phpMyAdmin**:
1. Nyalakan service **Apache** dan **MySQL** di XAMPP Control Panel.
2. *(Opsional)* Import `database/xampp_mysql.sql` lewat `http://localhost/phpmyadmin` (atau biarkan backend membuat database `sisa_bijak` secara otomatis).
3. Salin `backend/.env.example` menjadi `backend/.env`:
   ```env
   DB_BACKEND=mysql
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=
   MYSQL_DATABASE=sisa_bijak
   DEFAULT_PROFILE_ID=coffee_bar
   ```

---

## 9. Jupyter Notebook Evaluasi & Verifikasi

Seluruh perhitungan **evaluasi metrik & grafik per model** disajikan interaktif per cell dalam **4 file notebook** di `ml_engine/notebooks/`:
1. `00_flow_utama_sisa_bijak.ipynb` — Gambaran flow lengkap Step 1 → Step 5 + demo prediksi besok
2. `01_eda_preprocessing_dan_fitur.ipynb` — EDA, pembagian waktu 80/20, scaling, & output Feature Engineering
3. `02_evaluasi_model_xgboost_dan_quantile.ipynb` — Evaluasi Regresi (XGBoost + Quantile P90 vs Ridge Baseline) + 3 Grafik
4. `03_evaluasi_model_random_forest.ipynb` — Evaluasi Klasifikasi (Random Forest vs Logistic Baseline) + Confusion Matrix

Untuk men-generate dan menjalankan ulang seluruh sel di keempat notebook:
```bash
pip install -r requirements-notebooks.txt
python -m ml_engine.tahap_6_evaluasi_notebooks.buat_semua_notebook
```

Atau untuk melihat ringkasan **evaluasi metrik di terminal via Python (`.py`)**:
```bash
python -m ml_engine.tahap_6_evaluasi_notebooks.lihat_evaluasi_metrik
```

Untuk melatih ulang model ML secara manual lewat CLI:
```bash
python -m ml_engine.pipeline
```

Untuk menjalankan suite verifikasi end-to-end backend:
```bash
python -m backend.verify_api
```

---

## 10. Deployment Full-Stack (Vercel)

Repositori ini sudah dilengkapi konfigurasi full-stack serverless di `vercel.json` dan `api/index.py`:
- **Frontend:** Dibuild otomatis via `cd frontend && npm run build` ke `frontend/dist`.
- **Backend API:** Semua request `/api/*` diarahkan ke `api/index.py` (FastAPI) dengan `xgboost-cpu` khusus Linux agar muat dalam batas ukuran *serverless bundle* Vercel.
- Cukup hubungkan repositori GitHub ke dashboard **Vercel** lalu klik **Deploy** (tidak perlu mengubah konfigurasi build secara manual).

---

## 11. Tech Stack

- **Machine Learning & Data Science:** Python 3.12, Pandas, NumPy, Scikit-Learn, XGBoost, Joblib, Jupyter (`nbformat`, `nbclient`, Matplotlib, Seaborn)
- **Backend API:** FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0, PyMySQL, SQLite
- **Frontend UI:** React 18, TypeScript, Vite 5, Tailwind CSS 3, Recharts, Lucide React
- **Deployment:** Vercel (Frontend Static + Python Serverless Functions)
