import React from 'react';
import {
  AlertOctagon,
  ArrowUpRight,
  Flame,
  PiggyBank,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { ExecutiveKPIsDTO } from '../../types/api';

interface KPICardsProps {
  kpis: ExecutiveKPIsDTO;
  onFilterStopRestock: () => void;
  onFilterNeedRestock: () => void;
}

export const KPICards: React.FC<KPICardsProps> = ({
  kpis,
  onFilterStopRestock,
  onFilterNeedRestock,
}) => {
  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const horizonText =
    kpis.horizon_days === 30
      ? '1 Bulan'
      : kpis.horizon_days === 7
        ? '1 Minggu'
        : kpis.horizon_days === 3
          ? '3 Hari'
          : 'Esok Hari';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {/* CARD 1: UANG BELANJA DIHEMAT */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-gold-300/70 p-5 shadow-sm hover:shadow-gold-glow transition-all">
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-gold-200/40 to-transparent rounded-bl-full pointer-events-none" />
        <div className="flex items-start justify-between">
          <div className="w-11 h-11 rounded-xl bg-gold-100 border border-gold-300 flex items-center justify-center">
            <PiggyBank className="w-6 h-6 text-gold-700" />
          </div>
          <span className="flex items-center gap-1 text-[11px] font-bold text-gold-800 bg-gold-100 border border-gold-300 px-2 py-0.5 rounded-full">
            <ArrowUpRight className="w-3 h-3" />
            Hemat Modal
          </span>
        </div>
        <div className="mt-4">
          <p className="text-xs font-medium text-stone-500 uppercase tracking-wide">
            Uang Belanja Dihemat
          </p>
          <h3 className="text-2xl font-extrabold text-espresso-900 mt-1">
            {formatRupiah(kpis.total_capital_saved_rp)}
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            Karena tidak beli bahan yang stoknya masih aman
          </p>
        </div>
      </div>

      {/* CARD 2: PERKIRAAN PENJUALAN */}
      <div
        onClick={onFilterNeedRestock}
        className="relative overflow-hidden rounded-2xl bg-white border border-blue-200 p-5 shadow-sm hover:border-blue-400 cursor-pointer transition-all"
      >
        <div className="flex items-start justify-between">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
            <TrendingUp className="w-6 h-6" />
          </div>
          <span className="text-[11px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
            Perlu Beli: {kpis.need_restock_count}
          </span>
        </div>
        <div className="mt-4">
          <p className="text-xs font-medium text-stone-500 uppercase tracking-wide">
            Perkiraan Terjual ({horizonText})
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <h3 className="text-2xl font-extrabold text-espresso-900">
              {kpis.total_predicted_portions_horizon.toLocaleString('id-ID')}
            </h3>
            <span className="text-sm font-semibold text-stone-500">Porsi</span>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Est. Omzet: {formatRupiah(kpis.projected_revenue_horizon_rp)}
          </p>
        </div>
      </div>

      {/* CARD 3: BAHAN JANGAN BELI DULU */}
      <div
        onClick={onFilterStopRestock}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-50 to-terracotta-50 border border-rose-300 p-5 shadow-sm hover:shadow-crimson-glow cursor-pointer transition-all"
      >
        <div className="flex items-start justify-between">
          <div className="w-11 h-11 rounded-xl bg-rose-100 border border-rose-300 flex items-center justify-center text-rose-700">
            <AlertOctagon className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-800 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-full">
            Lihat Daftar
          </span>
        </div>
        <div className="mt-4">
          <p className="text-xs font-bold text-rose-800 uppercase tracking-wide flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" />
            Bahan Tak Perlu Beli
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <h3 className="text-2xl font-extrabold text-rose-950">
              {kpis.stop_restock_count + kpis.hold_count} Bahan
            </h3>
            <span className="text-xs font-bold text-terracotta-700">
              ({kpis.spoilage_danger_count} Rawan Basi)
            </span>
          </div>
          <p className="text-xs text-rose-700 mt-1">
            Stok masih cukup, tunda belanja agar tak mubazir
          </p>
        </div>
      </div>

      {/* CARD 4: EFISIENSI DAPUR & SELISIH */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-terracotta-200 p-5 shadow-sm hover:shadow-terracotta-glow transition-all">
        <div className="flex items-start justify-between">
          <div className="w-11 h-11 rounded-xl bg-terracotta-50 border border-terracotta-200 flex items-center justify-center text-terracotta-600">
            <Flame className="w-6 h-6" />
          </div>
          <span className="text-[11px] font-bold text-terracotta-800 bg-terracotta-50 border border-terracotta-200 px-2 py-0.5 rounded-full">
            Selisih Besar: {kpis.audit_anomaly_count}
          </span>
        </div>
        <div className="mt-4">
          <p className="text-xs font-medium text-stone-500 uppercase tracking-wide">
            Skor Efisiensi Bahan Dapur
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <h3 className="text-2xl font-extrabold text-terracotta-700">
              {kpis.waste_prevention_index_pct}%
            </h3>
            <span className="text-xs font-semibold text-stone-500">Terjaga</span>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Potensi kebocoran terakhir: {formatRupiah(kpis.audit_shrinkage_loss_rp)}
          </p>
        </div>
      </div>
    </div>
  );
};
