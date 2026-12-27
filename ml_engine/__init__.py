"""
SISA-BIJAK Machine Learning Engine Package.

Disusun berurutan sesuai tahapan Sains Data agar mudah dipelajari & dipresentasikan:
1. `tahap_1_data`               -> Generator & pembaca data dummy 365 hari
2. `tahap_2_eda`                -> Exploratory Data Analysis (cek data, pola menu, kategori basi)
3. `tahap_3_preprocessing`      -> Split waktu 80/20, OneHotEncoder, StandardScaler
4. `tahap_4_feature_engineering`-> Membuat fitur lag/cuaca & rasio risiko -> hasilkan (X, y)
5. `tahap_5_models`             -> Model Utama (XGBoost, Random Forest), Pendukung (Quantile P90),
                                   & Pembanding Baseline (Ridge, Logistic Regression)
6. `tahap_6_evaluasi_notebooks` -> Pembangkit Jupyter Notebook evaluasi metrik + grafik
7. `flow_training.py`           -> Alur lengkap Tahap 1 s/d 5 untuk menghasilkan `.joblib`
"""
