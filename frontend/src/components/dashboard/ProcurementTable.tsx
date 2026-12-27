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
}

const RISK_BADGE_MAP: Record<RiskClass, { label: string; cls: string }> = {
  CRITICAL_STOCKOUT: {
    label: 'CRITICAL STOCKOUT',
    cls: 'bg-rose-100 text-rose-900 border-rose-300',
  },
  HEALTHY_RESTOCK: {
    label: 'HEALTHY RESTOCK',
    cls: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  OVERSTOCK_HOLD: {
    label: 'OVERSTOCK HOLD',
    cls: 'bg-gold-100 text-gold-900 border-gold-300',
  },
  SPOILAGE_DANGER: {
    label: 'SPOILAGE DANGER',
    cls: 'bg-gradient-to-r from-rose-700 to-terracotta-600 text-white border-rose-700',
  },
};

export const ProcurementTable: React.FC<ProcurementTableProps> = ({
  plans,
  activeFilter,
  onFilterChange,
  storeName,
}) => {
  const [copiedWA, setCopiedWA] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ProcurementPlanDTO | null>(null);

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
    const beliItems = plans.filter((p) => p.action_status === 'BELI');
    const stopItems = plans.filter((p) => p.action_status !== 'BELI');

    let text = `*REKOMENDASI PENGADAAN SISA-BIJAK*\n`;
    text += `*Unit Usaha:* ${storeName}\n-------------------------------------\n\n`;
    if (beliItems.length > 0) {
      text += `*ORDER RESTOCK:*\n`;
      beliItems.forEach((item, idx) => {
        text += `${idx + 1}. ${item.ingredient_name}: *${item.net_recommendation} ${item.unit}* (Est. ${formatRupiah(item.estimated_cost)})\n`;
      });
      text += `\n`;
    }
    if (stopItems.length > 0) {
      text += `*TAHAN / JANGAN BELI (RISIKO DEAD-STOCK):*\n`;
      stopItems.forEach((item) => {
        text += `- ${item.ingredient_name} (${item.risk_class} · Stok cukup ${item.days_of_supply} hari)\n`;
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
              Tabel Keputusan Pengadaan & Klasifikasi Risiko ML
            </h3>
            <span className="text-xs bg-parchment-100 text-stone-700 font-bold px-2.5 py-0.5 rounded-full">
              {plans.length} Bahan Baku
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Kombinasi XGBoost Gross Forecast + Dynamic Safety Stock P90 + Random Forest Risk Classifier
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleCopyWhatsApp}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold shadow-sm transition-all"
          >
            {copiedWA ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedWA ? 'Tersalin!' : 'Salin Format Pesan'}</span>
          </button>

          <button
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
          Filter:
        </span>
        <button
          onClick={() => onFilterChange('ALL')}
          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
            activeFilter === 'ALL' ? 'bg-espresso-900 text-white' : 'text-stone-600 hover:bg-parchment-200'
          }`}
        >
          Semua ({plans.length})
        </button>
        <button
          onClick={() => onFilterChange('BELI')}
          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeFilter === 'BELI'
              ? 'bg-blue-700 text-white'
              : 'text-blue-800 hover:bg-blue-50 border border-blue-200'
          }`}
        >
          <ShoppingBag className="w-3 h-3" />
          Perlu Beli ({beliCount})
        </button>
        <button
          onClick={() => onFilterChange('STOP_RESTOCK')}
          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeFilter === 'STOP_RESTOCK'
              ? 'bg-terracotta-600 text-white'
              : 'text-terracotta-800 hover:bg-terracotta-50 border border-terracotta-200'
          }`}
        >
          <AlertOctagon className="w-3 h-3" />
          Hold / Stop Restock ({stopCount})
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-stone-600">
          <thead className="bg-parchment-100 text-[11px] font-bold text-espresso-900 uppercase tracking-wider border-b border-parchment-200">
            <tr>
              <th className="py-3 px-4">Bahan Baku</th>
              <th className="py-3 px-3 text-right">Stok Fisik</th>
              <th className="py-3 px-3 text-right">Gross Need (P50)</th>
              <th className="py-3 px-3 text-right">Dynamic Safety</th>
              <th className="py-3 px-3 text-right">Saran Belanja</th>
              <th className="py-3 px-3 text-center">Kelas Risiko (ML)</th>
              <th className="py-3 px-3 text-center">Keputusan</th>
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
                      Tahan {plan.days_of_supply} hari · Umur simpan {plan.shelf_life_days} hr
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-right font-semibold text-espresso-800">
                    {plan.current_stock} {plan.unit}
                  </td>
                  <td className="py-3.5 px-3 text-right font-medium text-stone-700">
                    {plan.gross_forecast_need} {plan.unit}
                  </td>
                  <td className="py-3.5 px-3 text-right text-stone-500">
                    {plan.dynamic_safety_stock} {plan.unit}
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
                        <span className="text-xs font-bold text-stone-400 line-through">
                          0 {plan.unit}
                        </span>
                        <div className="text-[10px] font-bold text-gold-700 mt-0.5">
                          Hemat {formatRupiah(plan.capital_saved)}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${riskMeta.cls}`}
                    >
                      {riskMeta.label}
                    </span>
                    <div className="text-[10px] text-stone-400 mt-0.5">
                      Conf: {(plan.risk_confidence * 100).toFixed(0)}%
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    {plan.action_status === 'BELI' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-700 text-white">
                        <ShoppingBag className="w-3 h-3" /> BELI
                      </span>
                    ) : plan.action_status === 'HOLD' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-gold-200 text-espresso-900">
                        <PauseCircle className="w-3 h-3" /> HOLD
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-700 text-white">
                        <AlertOctagon className="w-3 h-3" /> STOP RESTOCK
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <button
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
                onClick={() => setSelectedPlan(null)}
                className="text-stone-400 hover:text-espresso-900 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-parchment-50 border border-parchment-200">
                <p className="font-bold text-espresso-900 mb-1">Aksi Preskriptif Sistem:</p>
                <p className="text-terracotta-700 font-semibold">{selectedPlan.prescriptive_action}</p>
                <p className="text-stone-600 mt-1.5">{selectedPlan.reason}</p>
              </div>

              {selectedPlan.salvage_plan && (
                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1.5">
                  <p className="font-bold text-rose-900">
                    Simulasi Penyelamatan Overstock (Data Science):
                  </p>
                  <p className="text-stone-700">
                    Surplus: <strong>{selectedPlan.salvage_plan.excess_qty} {selectedPlan.unit}</strong>{' '}
                    · Target Menu: <strong>{selectedPlan.salvage_plan.target_menu_name}</strong>
                  </p>
                  <p className="text-stone-700">
                    Kuota: <strong>+{selectedPlan.salvage_plan.extra_portions_needed} porsi</strong>{' '}
                    dalam {selectedPlan.salvage_plan.clearance_window_days} hari · Diskon Aman HPP:{' '}
                    <strong>{selectedPlan.salvage_plan.recommended_discount_pct}%</strong> (
                    {formatRupiah(selectedPlan.salvage_plan.promo_price)})
                  </p>
                </div>
              )}

              <div className="p-3 rounded-xl bg-parchment-50 border border-parchment-200">
                <p className="font-bold text-espresso-900 mb-2">
                  Probabilitas Kelas Risiko (Random Forest Classifier):
                </p>
                <div className="space-y-1.5">
                  {Object.entries(selectedPlan.risk_probabilities).map(([cls, prob]) => (
                    <div key={cls} className="flex items-center gap-2">
                      <span className="w-36 font-mono text-[11px] text-stone-700">{cls}</span>
                      <div className="flex-1 h-2 bg-parchment-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-terracotta-600 rounded-full"
                          style={{ width: `${Math.round(prob * 100)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-bold">{(prob * 100).toFixed(0)}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setSelectedPlan(null)}
                className="w-full py-2.5 bg-espresso-900 hover:bg-espresso-800 text-white rounded-xl font-bold"
              >
                Tutup Rincian
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
