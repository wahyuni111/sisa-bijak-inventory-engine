import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen, FlaskConical, Layers, TrendingUp } from 'lucide-react';
import { MLEvaluationResponse } from '../../types/api';

interface ModelLabViewProps {
  metrics: MLEvaluationResponse | null;
}

export const ModelLabView: React.FC<ModelLabViewProps> = ({ metrics }) => {
  if (!metrics) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-parchment-200 text-center text-sm text-stone-500">
        Memuat laporan evaluasi model dari ML Engine...
      </div>
    );
  }

  const { demand_forecasting: reg, risk_classification: cls, dataset_stats } = metrics;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-espresso-900 text-white rounded-3xl p-6 sm:p-8 border border-gold-400/30 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-gold-400 text-xs font-bold uppercase tracking-wider">
              <FlaskConical className="w-4 h-4" />
              <span>Data Science Evaluation & Model Benchmark Lab</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
              Evaluasi Metrik Nyata: 2 Pilar ML SISA-BIJAK
            </h2>
            <p className="text-xs text-stone-300 mt-1">
              Dataset: <strong>{dataset_stats.days} hari</strong> ·{' '}
              <strong>{dataset_stats.sales_records.toLocaleString('id-ID')}</strong> baris POS ·{' '}
              <strong>{dataset_stats.inventory_records.toLocaleString('id-ID')}</strong> snapshot inventaris
            </p>
          </div>

          <div className="bg-espresso-800 border border-gold-400/30 rounded-2xl p-3.5 text-xs max-w-md">
            <p className="font-bold text-gold-300 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              Jupyter Notebooks Terpisah (.ipynb)
            </p>
            <ul className="text-stone-300 mt-1.5 space-y-0.5 font-mono text-[11px]">
              <li>• ml_engine/notebooks/01_eksplorasi_data_dummy.ipynb</li>
              <li>• ml_engine/notebooks/02_pilar1_demand_forecasting_xgboost.ipynb</li>
              <li>• ml_engine/notebooks/03_pilar2_risk_classification_random_forest.ipynb</li>
            </ul>
          </div>
        </div>
      </div>

      {/* PILLAR 1: REGRESSION EVALUATION */}
      <div className="bg-white rounded-3xl border border-parchment-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-parchment-100">
          <div>
            <h3 className="text-base font-extrabold text-espresso-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-terracotta-600" />
              Pilar 1: Demand Forecasting (Supervised Regression)
            </h3>
            <p className="text-xs text-stone-500">
              Chronological Split Cutoff: {reg.cutoff_date} (Train: {reg.train_rows} · Test: {reg.test_rows}) · 5-Fold TimeSeriesSplit XGBoost MAE: {reg.cv_5fold.xgb_mean_mae} ± {reg.cv_5fold.xgb_std_mae}
            </p>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-parchment-100 text-espresso-900 uppercase text-[11px] font-bold">
              <tr>
                <th className="py-2.5 px-4">Model</th>
                <th className="py-2.5 px-4 text-right">MAE (Porsi)</th>
                <th className="py-2.5 px-4 text-right">RMSE (Porsi)</th>
                <th className="py-2.5 px-4 text-right">MAPE (%)</th>
                <th className="py-2.5 px-4 text-right">WAPE (%)</th>
                <th className="py-2.5 px-4 text-right">R² Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-parchment-100">
              {reg.models.map((m) => (
                <tr key={m.model_name} className="hover:bg-parchment-50">
                  <td className="py-3 px-4 font-bold text-espresso-900">{m.model_name}</td>
                  <td className="py-3 px-4 text-right font-semibold">{m.mae}</td>
                  <td className="py-3 px-4 text-right font-semibold">{m.rmse}</td>
                  <td className="py-3 px-4 text-right">{m.mape_pct}%</td>
                  <td className="py-3 px-4 text-right">{m.wape_pct}%</td>
                  <td className="py-3 px-4 text-right font-extrabold text-terracotta-700">{m.r2}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Charts: Holdout Actual vs Predicted + Feature Importance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
          <div className="p-4 rounded-2xl bg-parchment-50 border border-parchment-200">
            <h4 className="text-xs font-bold text-espresso-900 mb-3">
              Holdout Test: Aktual POS vs Prediksi XGBoost
            </h4>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={reg.holdout_daily_comparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7DFD1" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="actual" name="Aktual" stroke="#1C1917" strokeWidth={2} />
                  <Line type="monotone" dataKey="predicted" name="XGBoost P50" stroke="#C85A32" strokeWidth={2} strokeDasharray="4 4" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-parchment-50 border border-parchment-200">
            <h4 className="text-xs font-bold text-espresso-900 mb-3">
              Top Feature Importance — XGBoost Regressor
            </h4>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reg.feature_importance.slice(0, 8)} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7DFD1" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="feature" type="category" tick={{ fontSize: 10 }} width={115} />
                  <Tooltip />
                  <Bar dataKey="importance" name="Importance" fill="#D4AF37" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* PILLAR 2: CLASSIFICATION EVALUATION */}
      <div className="bg-white rounded-3xl border border-parchment-200 p-6 shadow-sm space-y-5">
        <div className="pb-3 border-b border-parchment-100">
          <h3 className="text-base font-extrabold text-espresso-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-700" />
            Pilar 2: Stock Risk & Spoilage Classification (Multi-Class)
          </h3>
          <p className="text-xs text-stone-500">
            Chronological Split Cutoff: {cls.cutoff_date} (Train: {cls.train_rows} · Test: {cls.test_rows})
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-parchment-100 text-espresso-900 uppercase text-[11px] font-bold">
              <tr>
                <th className="py-2.5 px-4">Model Klasifikasi</th>
                <th className="py-2.5 px-4 text-right">Accuracy</th>
                <th className="py-2.5 px-4 text-right">Macro F1</th>
                <th className="py-2.5 px-4 text-right">Weighted F1</th>
                <th className="py-2.5 px-4 text-right">Macro Precision</th>
                <th className="py-2.5 px-4 text-right">Macro Recall</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-parchment-100">
              {cls.models.map((m) => (
                <tr key={m.model_name} className="hover:bg-parchment-50">
                  <td className="py-3 px-4 font-bold text-espresso-900">{m.model_name}</td>
                  <td className="py-3 px-4 text-right font-extrabold text-blue-800">{(m.accuracy * 100).toFixed(2)}%</td>
                  <td className="py-3 px-4 text-right font-bold">{(m.macro_f1 * 100).toFixed(2)}%</td>
                  <td className="py-3 px-4 text-right">{(m.weighted_f1 * 100).toFixed(2)}%</td>
                  <td className="py-3 px-4 text-right">{(m.macro_precision * 100).toFixed(2)}%</td>
                  <td className="py-3 px-4 text-right">{(m.macro_recall * 100).toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Confusion Matrix + Feature Importance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-4 rounded-2xl bg-parchment-50 border border-parchment-200 overflow-x-auto">
            <h4 className="text-xs font-bold text-espresso-900 mb-3">
              Confusion Matrix — Random Forest Classifier
            </h4>
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr>
                  <th className="p-2 text-left text-stone-500">Aktual \ Prediksi</th>
                  {cls.labels.map((lbl) => (
                    <th key={lbl} className="p-2 text-center font-bold text-espresso-900">
                      {lbl.replace('_', '\n')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cls.confusion_matrix.map((row, rIdx) => (
                  <tr key={cls.labels[rIdx]} className="border-t border-parchment-200">
                    <td className="p-2 font-bold text-espresso-900">{cls.labels[rIdx]}</td>
                    {row.map((val, cIdx) => {
                      const isDiag = rIdx === cIdx;
                      return (
                        <td
                          key={`${rIdx}-${cIdx}`}
                          className={`p-2 text-center font-extrabold rounded ${
                            isDiag
                              ? 'bg-gold-200 text-espresso-950'
                              : val > 0
                                ? 'bg-rose-100 text-rose-900'
                                : 'text-stone-400'
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-2xl bg-parchment-50 border border-parchment-200">
            <h4 className="text-xs font-bold text-espresso-900 mb-3">
              Feature Importance — Random Forest Risk Classifier
            </h4>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cls.feature_importance} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7DFD1" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="feature" type="category" tick={{ fontSize: 10 }} width={130} />
                  <Tooltip />
                  <Bar dataKey="importance" name="Importance" fill="#C85A32" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
