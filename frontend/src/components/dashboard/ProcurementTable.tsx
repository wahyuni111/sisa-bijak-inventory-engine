import React, { useState } from 'react';
import {
  AlertOctagon,
  Check,
  Copy,
  Filter,
  HelpCircle,
  Package,
  PauseCircle,
  Printer,
  ShoppingBag,
} from 'lucide-react';
import { ProcurementPlanDTO, RiskClass } from '../../types/api';

interface ProcurementTableProps {
  plans: ProcurementPlanDTO[];
  activeFilter: 'ALL' | 'BELI' | 'STOP_RESTOCK';
  onFilterChange: (filter: 'ALL' | 'BELI' | 'STOP_RESTOCK') => void;
  storeName: string;
  horizonDays: number;
}

const RISK_BADGE_MAP: Record<RiskClass, { label: string; cls: string }> = {
  CRITICAL_STOCKOUT: {
    label: 'Stok Hampir Habis',
    cls: 'bg-rose-100 text-rose-900 border-rose-300',
  },
  HEALTHY_RESTOCK: {
    label: 'Belanja Normal',
    cls: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  OVERSTOCK_HOLD: {
    label: 'Stok Masih Banyak',
    cls: 'bg-gold-100 text-gold-900 border-gold-300',
  },
  SPOILAGE_DANGER: {
    label: 'Rawan Basi / Menumpuk',
    cls: 'bg-gradient-to-r from-rose-700 to-terracotta-600 text-white border-rose-700',
  },
};

export const ProcurementTable: React.FC<ProcurementTableProps> = ({
  plans,
  activeFilter,
  onFilterChange,
  storeName,
  horizonDays,
}) => {
  const [copiedWA, setCopiedWA] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ProcurementPlanDTO | null>(null);

  const horizonText =
    horizonDays === 30 ? '1 Bulan' : horizonDays === 7 ? '1 Minggu' : '3 Hari';

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const filteredPlans = plans.filter((p) => {
    if (activeFilter === 'BELI') return p.action_status === 'BELI';
    if (activeFilter === 'STOP_RESTOCK') return p.action_status !== 'BELI';
    return true;
  });

  const beliCount = plans.filter((p) => p.action_status === 'BELI').length;
  const stopCount = plans.filter((p) => p.action_status !== 'BELI').length;

  const handleCopyWhatsApp = () => {
    const beliItems = plans.filter((p) => p.net_recommendation_horizon > 0);
    const stopItems = plans.filter((p) => p.action_status !== 'BELI');

    let text = `*DAFTAR BELANJA BAHAN BAKU (${horizonText.toUpperCase()})*\n`;
    text += `*Usaha:* ${storeName}\n-------------------------------------\n\n`;
    if (beliItems.length > 0) {
      text += `*PERLU DIBELI (${horizonText}):*\n`;
      beliItems.forEach((item, idx) => {
        text += `${idx + 1}. ${item.ingredient_name}: *${item.net_recommendation_horizon} ${item.unit}* (Perkiraan ${formatRupiah(item.estimated_cost_horizon)})\n`;
      });
      text += `\n`;
    }
    if (stopItems.length > 0) {
      text += `*JANGAN BELI DULU (STOK MASIH CUKUP):*\n`;
      stopItems.forEach((item) => {
        text += `- ${item.ingredient_name} (Sisa gudang cukup ${item.days_of_supply} hari)\n`;
      });
    }
    navigator.clipboard.writeText(text);
    setCopiedWA(true);
    setTimeout(() => setCopiedWA(false), 3000);
  };

  return (
    <div className="bg-white rounded-2xl border border-parchment-200 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-parchment-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-espresso-900">
              Daftar Saran Belanja Bahan Baku
            </h3>
            <span className="text-xs bg-parchment-100 text-stone-700 font-bold px-2.5 py-0.5 rounded-full">
              Skala: {horizonText}
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Dihitung dari sisa stok di gudang, perkiraan penjualan, dan cadangan aman agar bahan tidak terbuang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold shadow-sm transition-all"
          >
            {copiedWA ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedWA ? 'Tersalin ke Clipboard!' : 'Salin Daftar WhatsApp'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white text-xs font-semibold shadow-sm transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="px-5 py-2.5 bg-parchment-50 border-b border-parchment-200 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-stone-500 flex items-center gap-1 mr-1">
          <Filter className="w-3.5 h-3.5" />
          Tampilkan:
        </span>
        <button
          type="button"
          onClick={() => onFilterChange('ALL')}
          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
            activeFilter === 'ALL' ? 'bg-espresso-900 text-white' : 'text-stone-600 hover:bg-parchment-200'
          }`}
        >
          Semua Bahan ({plans.length})
        </button>
        <button
          type="button"
          onClick={() => onFilterChange('BELI')}
          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeFilter === 'BELI'
              ? 'bg-blue-700 text-white'
              : 'text-blue-800 hover:bg-blue-50 border border-blue-200'
          }`}
        >
          <ShoppingBag className="w-3 h-3" />
          Perlu Beli Esok ({beliCount})
        </button>
        <button
          type="button"
          onClick={() => onFilterChange('STOP_RESTOCK')}
          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeFilter === 'STOP_RESTOCK'
              ? 'bg-terracotta-600 text-white'
              : 'text-terracotta-800 hover:bg-terracotta-50 border border-terracotta-200'
          }`}
        >
          <AlertOctagon className="w-3 h-3" />
          Tahan / Jangan Beli ({stopCount})
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-stone-600">
          <thead className="bg-parchment-100 text-[11px] font-bold text-espresso-900 uppercase tracking-wider border-b border-parchment-200">
            <tr>
              <th className="py-3 px-4">Bahan Baku</th>
              <th className="py-3 px-3 text-right">Sisa di Gudang</th>
              <th className="py-3 px-3 text-right">Pakai Esok</th>
              <th className="py-3 px-3 text-right">Belanja Esok</th>
              <th className="py-3 px-3 text-right">Kebutuhan {horizonText}</th>
              <th className="py-3 px-3 text-center">Kondisi Stok</th>
              <th className="py-3 px-3 text-center">Saran Keputusan</th>
              <th className="py-3 px-3 text-center">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-parchment-100">
            {filteredPlans.map((plan) => {
              const riskMeta = RISK_BADGE_MAP[plan.risk_class] || RISK_BADGE_MAP.HEALTHY_RESTOCK;
              const isBuy = plan.action_status === 'BELI';
              return (
                <tr key={plan.ingredient_id} className="hover:bg-parchment-50 transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-espresso-900">{plan.ingredient_name}</p>
                    <p className="text-[11px] text-stone-500">
                      Cukup {plan.days_of_supply} hari · Umur simpan {plan.shelf_life_days} hr
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-right font-semibold text-espresso-800">
                    {plan.current_stock} {plan.unit}
                  </td>
                  <td className="py-3.5 px-3 text-right font-medium text-stone-700">
                    {plan.gross_forecast_need} {plan.unit}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    {isBuy ? (
                      <div>
                        <span className="text-sm font-extrabold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-200">
                          +{plan.net_recommendation} {plan.unit}
                        </span>
                        <div className="text-[10px] text-stone-500 mt-0.5">
                          {formatRupiah(plan.estimated_cost)}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <span className="text-xs font-bold text-stone-400">0 {plan.unit}</span>
                        <div className="text-[10px] font-bold text-gold-700 mt-0.5">
                          Hemat {formatRupiah(plan.capital_saved)}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <span className="font-bold text-espresso-900">
                      {plan.net_recommendation_horizon} {plan.unit}
                    </span>
                    <div className="text-[10px] text-stone-500">
                      {plan.net_recommendation_horizon > 0
                        ? formatRupiah(plan.estimated_cost_horizon)
                        : 'Cukup dari stok'}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${riskMeta.cls}`}
                    >
                      {plan.risk_label || riskMeta.label}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    {plan.action_status === 'BELI' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-700 text-white">
                        <ShoppingBag className="w-3 h-3" /> Beli
                      </span>
                    ) : plan.action_status === 'HOLD' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-gold-200 text-espresso-900">
                        <PauseCircle className="w-3 h-3" /> Tahan Dulu
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-700 text-white">
                        <AlertOctagon className="w-3 h-3" /> Jangan Beli
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => setSelectedPlan(plan)}
                      className="p-1.5 rounded-lg hover:bg-parchment-200 text-stone-500 hover:text-espresso-900"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bottom Total Bar */}
      <div className="p-4 bg-parchment-50 border-t border-parchment-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-700">
        <span>
          Total perkiraan anggaran belanja esok hari:{' '}
          <strong className="text-espresso-900">
            {formatRupiah(plans.filter((p) => p.action_status === 'BELI').reduce((a, b) => a + b.estimated_cost, 0))}
          </strong>
        </span>
        <span>
          Perkiraan anggaran {horizonText}:{' '}
          <strong className="text-terracotta-700">
            {formatRupiah(plans.reduce((a, b) => a + b.estimated_cost_horizon, 0))}
          </strong>
        </span>
      </div>

      {/* Detail Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso-950/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-parchment-200">
            <div className="flex items-center justify-between pb-3 border-b border-parchment-100">
              <h4 className="font-bold text-base text-espresso-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-terracotta-600" />
                {selectedPlan.ingredient_name}
              </h4>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="text-stone-400 hover:text-espresso-900 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-parchment-50 border border-parchment-200">
                <p className="font-bold text-espresso-900 mb-1">Penjelasan &amp; Saran Usaha:</p>
                <p className="text-terracotta-700 font-semibold">{selectedPlan.prescriptive_action}</p>
                <p className="text-stone-600 mt-1.5">{selectedPlan.reason}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-parchment-50 border border-parchment-200">
                  <span className="text-[10px] text-stone-500 uppercase block">Cadangan Aman</span>
                  <strong className="text-sm text-espresso-900">
                    {selectedPlan.dynamic_safety_stock} {selectedPlan.unit}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-parchment-50 border border-parchment-200">
                  <span className="text-[10px] text-stone-500 uppercase block">
                    Total Kebutuhan ({horizonText})
                  </span>
                  <strong className="text-sm text-espresso-900">
                    {selectedPlan.gross_horizon_need} {selectedPlan.unit}
                  </strong>
                </div>
              </div>

              {selectedPlan.salvage_plan && (
                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1">
                  <p className="font-bold text-rose-900">Saran Habiskan Stok Berlebih:</p>
                  <p className="text-stone-700">
                    Target Jual:{' '}
                    <strong>+{selectedPlan.salvage_plan.extra_portions_needed} porsi</strong>{' '}
                    {selectedPlan.salvage_plan.target_menu_name} dalam{' '}
                    {selectedPlan.salvage_plan.clearance_window_days} hari
                  </p>
                  <p className="text-stone-700">
                    Saran Diskon:{' '}
                    <strong>{selectedPlan.salvage_plan.recommended_discount_pct}%</strong> (Harga promo{' '}
                    {formatRupiah(selectedPlan.salvage_plan.promo_price)}, masih untung di atas modal{' '}
                    {formatRupiah(selectedPlan.salvage_plan.estimated_menu_cogs)})
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="w-full py-2.5 bg-espresso-900 hover:bg-espresso-800 text-white rounded-xl font-bold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
