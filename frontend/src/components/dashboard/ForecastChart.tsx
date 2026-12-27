import React from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CloudRain, Info } from 'lucide-react';
import { MenuForecastDTO, SimulationDTO, TrendPointDTO } from '../../types/api';

interface ForecastChartProps {
  trendData: TrendPointDTO[];
  menuForecasts: MenuForecastDTO[];
  simulation: SimulationDTO;
}

export const ForecastChart: React.FC<ForecastChartProps> = ({
  trendData,
  menuForecasts,
  simulation,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Main 7-day Trend + P90 Band */}
      <div className="lg:col-span-2 bg-white rounded-2xl border border-parchment-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-parchment-100">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-espresso-900">
                Tren Penjualan Aktual & Proyeksi Autoregressive (P50–P90)
              </h3>
              <span className="text-[11px] bg-gold-100 text-gold-800 font-bold px-2 py-0.5 rounded-full border border-gold-300">
                XGBoost + Quantile
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              4 hari penjualan POS terakhir dilanjutkan 3 hari proyeksi ke depan beserta batas atas P90
            </p>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-parchment-50 border border-parchment-200 text-xs text-stone-700 self-start">
            <CloudRain className="w-3.5 h-3.5 text-blue-600" />
            <span>Hujan {simulation.rainfall_mm} mm · {simulation.temperature_c}°C</span>
          </div>
        </div>

        <div className="h-64 sm:h-72 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={trendData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="p90WarmGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#D4AF37" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4EFE6" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: '#57534E' }}
                axisLine={{ stroke: '#E7DFD1' }}
                tickLine={false}
              />
              <YAxis tick={{ fontSize: 11, fill: '#57534E' }} axisLine={false} tickLine={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const p = payload[0].payload as TrendPointDTO;
                    return (
                      <div className="bg-espresso-900 text-white p-3 rounded-xl shadow-xl text-xs border border-gold-400/30">
                        <p className="font-bold text-gold-300">
                          {p.day_name}, {p.date} ({p.is_forecast ? 'Prediksi ML' : 'Data Historis'})
                        </p>
                        <p className="mt-1">
                          Total P50: <strong>{p.total_portions} porsi</strong>
                        </p>
                        {p.is_forecast && (
                          <p className="text-terracotta-200">
                            Batas Atas P90: <strong>{p.p90_upper} porsi</strong>
                          </p>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '11px' }} />
              <Area
                name="Batas Atas P90 (Buffer)"
                type="monotone"
                dataKey="p90_upper"
                stroke="#D4AF37"
                strokeDasharray="4 4"
                fill="url(#p90WarmGrad)"
              />
              <Line
                name="Porsi Aktual / Prediksi P50"
                type="monotone"
                dataKey="total_portions"
                stroke="#C85A32"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#1C1917', stroke: '#FFFFFF', strokeWidth: 1.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 flex items-center gap-2 text-[11px] text-stone-600 bg-parchment-50 rounded-xl p-2.5 border border-parchment-200">
          <Info className="w-3.5 h-3.5 text-terracotta-600 shrink-0" />
          <span>
            Selisih antara kurva P90 dan P50 digunakan langsung sebagai dasar perhitungan Dynamic Safety Stock.
          </span>
        </div>
      </div>

      {/* Per-Menu Forecast Breakdown */}
      <div className="bg-white rounded-2xl border border-parchment-200 p-5 shadow-sm flex flex-col">
        <h3 className="text-base font-bold text-espresso-900 pb-3 border-b border-parchment-100">
          Prediksi Per Menu Esok Hari
        </h3>
        <div className="mt-3 space-y-2.5 flex-1 overflow-y-auto">
          {menuForecasts.map((m) => (
            <div
              key={m.menu_id}
              className="p-3 rounded-xl bg-parchment-50 border border-parchment-200 flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs font-bold text-espresso-900">{m.menu_name}</p>
                <p className="text-[11px] text-stone-500">
                  {m.category} · Error σ = ±{m.residual_std}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-extrabold text-terracotta-700">
                  {Math.round(m.predicted_portions)} porsi
                </p>
                <p className="text-[10px] font-semibold text-stone-500">
                  P90: {Math.round(m.predicted_p90)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
