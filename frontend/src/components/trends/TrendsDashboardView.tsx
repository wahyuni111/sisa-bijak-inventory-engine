import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertOctagon,
  Award,
  Flame,
  PackageX,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { HorizonDays, TrendsDTO } from '../../types/api';

interface TrendsDashboardViewProps {
  trends: TrendsDTO;
  horizonDays: HorizonDays;
  isLoading: boolean;
  onChangeHorizon: (days: HorizonDays) => void;
}

type TrendSubTab = 'all' | 'menu' | 'stock' | 'overstock' | 'leakage';

export const TrendsDashboardView: React.FC<TrendsDashboardViewProps> = ({
  trends,
  horizonDays,
  isLoading,
  onChangeHorizon,
}) => {
  const [subTab, setSubTab] = useState<TrendSubTab>('all');

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const horizonLabel =
    horizonDays === 30 ? '1 Bulan (30 Hari)' : horizonDays === 7 ? '1 Minggu (7 Hari)' : '3 Hari';

  const topMenus = trends.menu_trends.filter((m) => m.tier === 'TOP_SELLER');
  const lowMenus = trends.menu_trends.filter((m) => m.tier === 'LOW_DEMAND');

  const subTabs: { id: TrendSubTab; label: string }[] = [
    { id: 'all', label: 'Semua Tren' },
    { id: 'menu', label: 'Tren Menu' },
    { id: 'stock', label: 'Tren Stok & Pemakaian' },
    { id: 'overstock', label: 'Bahan Tak Perlu Beli' },
    { id: 'leakage', label: 'Tren Kebocoran Uang' },
  ];

  const horizons: { days: HorizonDays; label: string }[] = [
    { days: 3, label: '3 Hari' },
    { days: 7, label: '1 Minggu' },
    { days: 30, label: '1 Bulan' },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Time Horizon + Sub-Navbar */}
      <div className="bg-espresso-900 text-white rounded-3xl p-5 sm:p-6 border border-gold-400/30 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">
              Pantauan Tren Usaha ({horizonLabel})
            </h2>
            <p className="text-xs text-stone-300 mt-1">
              Lihat menu paling laris, menu yang sepi peminat, pergerakan stok bahan, hingga potensi uang bocor di dapur.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-espresso-950 p-1 rounded-xl border border-stone-700 self-start">
            <span className="text-[11px] text-stone-400 font-semibold px-2">Skala Waktu:</span>
            {horizons.map((h) => (
              <button
                key={h.days}
                type="button"
                disabled={isLoading}
                onClick={() => onChangeHorizon(h.days)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  horizonDays === h.days
                    ? 'bg-gold-400 text-espresso-950'
                    : 'text-stone-300 hover:text-white hover:bg-espresso-800'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </div>

        {/* Internal Sub-Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-white/10">
          {subTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                subTab === t.id
                  ? 'bg-terracotta-500 text-white shadow-sm'
                  : 'bg-espresso-800/80 text-stone-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: TREN MENU (LARIS VS KURANG LAKU) */}
      {(subTab === 'all' || subTab === 'menu') && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Menu Paling Laris */}
            <div className="bg-white rounded-2xl border border-gold-300 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-espresso-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-gold-600" />
                  Menu Paling Laris ({horizonLabel})
                </h3>
                <span className="text-[11px] font-bold bg-gold-100 text-gold-900 px-2.5 py-0.5 rounded-full">
                  Prioritas Stok
                </span>
              </div>
              <div className="space-y-2.5">
                {topMenus.map((m) => (
                  <div
                    key={m.menu_id}
                    className="p-3.5 rounded-xl bg-parchment-50 border border-parchment-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-sm text-espresso-900">{m.menu_name}</p>
                      <p className="text-xs text-stone-600 mt-0.5">{m.advice}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-extrabold text-terracotta-700">
                        {m.sold_period.toLocaleString('id-ID')} porsi
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {formatRupiah(m.revenue_period_rp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Menu Kurang Laku / Tidak Perlu Dibuat Banyak */}
            <div className="bg-white rounded-2xl border border-rose-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-espresso-900 flex items-center gap-2">
                  <TrendingDown className="w-5 h-5 text-rose-700" />
                  Menu Sepi / Buat Saat Ada Pesanan Saja
                </h3>
                <span className="text-[11px] font-bold bg-rose-100 text-rose-900 px-2.5 py-0.5 rounded-full">
                  Kurangi Stok Bahan
                </span>
              </div>
              <div className="space-y-2.5">
                {lowMenus.map((m) => (
                  <div
                    key={m.menu_id}
                    className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-sm text-espresso-900">{m.menu_name}</p>
                      <p className="text-xs text-rose-800 mt-0.5">{m.advice}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-extrabold text-rose-800">
                        {m.sold_period.toLocaleString('id-ID')} porsi
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Rata-rata {m.avg_daily} /hari
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Menu Comparison Chart */}
          <div className="bg-white rounded-2xl border border-parchment-200 p-5 shadow-sm">
            <h4 className="text-sm font-bold text-espresso-900 mb-3">
              Perbandingan Penjualan vs Perkiraan Semua Menu ({horizonLabel})
            </h4>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trends.menu_trends} margin={{ top: 5, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F4EFE6" />
                  <XAxis dataKey="menu_name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="sold_period" name={`Terjual (${horizonLabel})`} fill="#1C1917" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="projected_period" name={`Perkiraan Berikutnya (${horizonLabel})`} fill="#D4AF37" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: TREN STOK & PEMAKAIAN */}
      {(subTab === 'all' || subTab === 'stock') && (
        <div className="bg-white rounded-2xl border border-parchment-200 p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-espresso-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-terracotta-600" />
              Tren Pemakaian Nilai Bahan &amp; Stok Menumpuk ({horizonLabel})
            </h3>
            <p className="text-xs text-stone-500">
              Menunjukkan nilai bahan baku yang terpakai harian dibanding nilai uang yang mengendap karena stok berlebih.
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends.daily_series} margin={{ top: 10, right: 15, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="stockUsedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="overstockValGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C85A32" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C85A32" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F4EFE6" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `Rp ${Math.round(v / 1000)}rb`} />
                <Tooltip formatter={(val: number) => formatRupiah(val)} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area
                  type="monotone"
                  dataKey="stock_used_rp"
                  name="Nilai Bahan Terpakai (Rp)"
                  stroke="#2563EB"
                  fill="url(#stockUsedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="overstock_value_rp"
                  name="Uang Tertahan di Stok Berlebih (Rp)"
                  stroke="#C85A32"
                  fill="url(#overstockValGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* SECTION 3: TREN BAHAN TAK PERLU BELI */}
      {(subTab === 'all' || subTab === 'overstock') && (
        <div className="bg-white rounded-2xl border border-gold-300 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-espresso-900 flex items-center gap-2">
                <PackageX className="w-5 h-5 text-terracotta-700" />
                Tren Bahan yang Tidak Perlu Beli Dulu
              </h3>
              <p className="text-xs text-stone-500">
                Daftar bahan yang sering menumpuk di gudang selama {horizonLabel} terakhir.
              </p>
            </div>
            <span className="text-xs font-bold bg-gold-100 text-gold-900 px-3 py-1 rounded-full self-start">
              {trends.unnecessary_stock_trends.length} Bahan Terpantau
            </span>
          </div>

          {trends.unnecessary_stock_trends.length === 0 ? (
            <p className="text-xs text-stone-500 bg-parchment-50 p-4 rounded-xl">
              Bagus! Tidak ada bahan yang menumpuk berlebih pada periode ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-parchment-100 text-espresso-900 uppercase text-[11px] font-bold">
                  <tr>
                    <th className="py-2.5 px-4">Bahan Baku</th>
                    <th className="py-2.5 px-3 text-right">Sisa Saat Ini</th>
                    <th className="py-2.5 px-3 text-right">Cukup Untuk</th>
                    <th className="py-2.5 px-3 text-right">Hari Menumpuk</th>
                    <th className="py-2.5 px-3 text-right">Uang Mengendap</th>
                    <th className="py-2.5 px-4">Saran Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-parchment-100">
                  {trends.unnecessary_stock_trends.map((item) => (
                    <tr key={item.ingredient_id} className="hover:bg-parchment-50">
                      <td className="py-3 px-4">
                        <p className="font-bold text-espresso-900">{item.ingredient_name}</p>
                        <span className="text-[10px] font-semibold text-terracotta-700">
                          {item.status_text}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold">
                        {item.current_stock} {item.unit}
                      </td>
                      <td className="py-3 px-3 text-right">{item.days_of_supply} hari</td>
                      <td className="py-3 px-3 text-right font-bold">
                        {item.overstock_days_in_period} / {horizonDays} hari
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold text-terracotta-700">
                        {formatRupiah(item.tied_up_capital_rp)}
                      </td>
                      <td className="py-3 px-4 text-stone-700">{item.advice}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: TREN KEBOCORAN UANG DAPUR */}
      {(subTab === 'all' || subTab === 'leakage') && (
        <div className="bg-white rounded-2xl border border-rose-200 p-5 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-parchment-100">
            <div>
              <h3 className="text-base font-extrabold text-espresso-900 flex items-center gap-2">
                <Wallet className="w-5 h-5 text-rose-700" />
                Tren Kebocoran Uang &amp; Selisih Bahan Dapur ({horizonLabel})
              </h3>
              <p className="text-xs text-stone-500">
                Menghitung rupiah yang hilang saat stok fisik lebih sedikit dari catatan penjualan resep.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 text-xs">
              <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200">
                <span className="text-[10px] text-rose-700 uppercase font-bold block">
                  Total Kebocoran ({horizonLabel})
                </span>
                <strong className="text-sm font-extrabold text-rose-900">
                  {formatRupiah(trends.money_leakage_trends.total_leakage_rp)}
                </strong>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-parchment-50 border border-parchment-200">
                <span className="text-[10px] text-stone-500 uppercase font-bold block">
                  Rata-Rata per Hari
                </span>
                <strong className="text-sm font-extrabold text-espresso-900">
                  {formatRupiah(trends.money_leakage_trends.avg_daily_leakage_rp)}
                </strong>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-parchment-50 border border-parchment-200">
                <span className="text-[10px] text-stone-500 uppercase font-bold block">
                  Selisih Besar
                </span>
                <strong className="text-sm font-extrabold text-terracotta-700 flex items-center gap-1">
                  <AlertOctagon className="w-3.5 h-3.5" />
                  {trends.money_leakage_trends.anomaly_events_count} Kejadian
                </strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trends.daily_series} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F4EFE6" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `Rp ${Math.round(v / 1000)}rb`} />
                  <Tooltip formatter={(val: number) => formatRupiah(val)} />
                  <Bar dataKey="leakage_loss_rp" name="Potensi Uang Bocor (Rp)" fill="#9F1239" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-espresso-900 uppercase tracking-wide flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-700" />
                Bahan Penyebab Selisih Terbesar
              </h4>
              {trends.money_leakage_trends.top_culprits.length === 0 ? (
                <p className="text-xs text-stone-500 bg-parchment-50 p-4 rounded-xl">
                  Tidak ada catatan kebocoran uang di periode ini.
                </p>
              ) : (
                trends.money_leakage_trends.top_culprits.map((c) => (
                  <div
                    key={c.ingredient_id}
                    className="p-3 rounded-xl bg-rose-50/40 border border-rose-200 flex items-start justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-xs text-espresso-900">{c.ingredient_name}</p>
                      <p className="text-[11px] text-stone-600 mt-0.5">{c.advice}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-extrabold text-xs text-rose-800">
                        {formatRupiah(c.total_lost_rp)}
                      </p>
                      <p className="text-[10px] text-stone-500">
                        -{c.total_lost_qty} {c.unit} ({c.incident_days}x)
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
