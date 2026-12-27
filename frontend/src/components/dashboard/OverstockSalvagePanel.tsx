import React from 'react';
import { Flame, Sparkles, Tag, Target, TrendingDown } from 'lucide-react';
import { ProcurementPlanDTO } from '../../types/api';

interface OverstockSalvagePanelProps {
  plans: ProcurementPlanDTO[];
}

export const OverstockSalvagePanel: React.FC<OverstockSalvagePanelProps> = ({ plans }) => {
  const salvageItems = plans.filter(
    (p) => p.salvage_plan !== null && p.salvage_plan !== undefined
  );

  if (salvageItems.length === 0) {
    return null;
  }

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="bg-white rounded-2xl border border-terracotta-200 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-parchment-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-terracotta-100 border border-terracotta-300 flex items-center justify-center text-terracotta-700">
              <Sparkles className="w-4 h-4" />
            </span>
            <h3 className="text-base font-extrabold text-espresso-900">
              Rekomendasi Penyelamatan Overstock (Prescriptive Data Science)
            </h3>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Menghubungkan bahan berlebih dari Klasifikasi ML ke menu pemicu (Reverse-BOM), target porsi clearance, dan batas diskon aman di atas HPP (COGS).
          </p>
        </div>
        <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-rose-100 text-rose-900 border border-rose-300 self-start">
          {salvageItems.length} Bahan Butuh Penyaluran Stok
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {salvageItems.map((item) => {
          const sp = item.salvage_plan!;
          const isSpoilage = item.risk_class === 'SPOILAGE_DANGER';

          return (
            <div
              key={item.ingredient_id}
              className={`rounded-2xl p-4 border transition-all space-y-3 ${
                isSpoilage
                  ? 'bg-gradient-to-br from-rose-50/80 to-terracotta-50/80 border-rose-300'
                  : 'bg-parchment-50 border-gold-300'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-sm text-espresso-900">
                      {item.ingredient_name}
                    </h4>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                        isSpoilage
                          ? 'bg-rose-700 text-white'
                          : 'bg-gold-200 text-espresso-950'
                      }`}
                    >
                      {item.risk_class.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Surplus: <strong className="text-rose-800">{sp.excess_qty} {item.unit}</strong>{' '}
                    · Potensi Rugi Basi:{' '}
                    <strong className="text-rose-900">
                      {formatRupiah(sp.potential_spoilage_loss_rp)}
                    </strong>
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-terracotta-800 bg-white border border-terracotta-200 px-2.5 py-1 rounded-xl">
                    <TrendingDown className="w-3.5 h-3.5" />
                    Waste -{sp.expected_waste_reduction_pct}%
                  </span>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-white/90 rounded-xl p-2.5 border border-parchment-200">
                  <p className="text-[10px] text-stone-500 uppercase font-semibold flex items-center gap-1">
                    <Target className="w-3 h-3 text-terracotta-600" />
                    Target Menu
                  </p>
                  <p className="font-bold text-espresso-900 mt-0.5 truncate" title={sp.target_menu_name}>
                    {sp.target_menu_name}
                  </p>
                  <p className="text-[10px] text-stone-500">
                    BOM: {sp.bom_qty_per_portion} {item.unit}/porsi
                  </p>
                </div>

                <div className="bg-white/90 rounded-xl p-2.5 border border-parchment-200">
                  <p className="text-[10px] text-stone-500 uppercase font-semibold flex items-center gap-1">
                    <Flame className="w-3 h-3 text-gold-700" />
                    Kuota Clearance
                  </p>
                  <p className="font-extrabold text-terracotta-700 mt-0.5">
                    +{sp.extra_portions_needed} porsi
                  </p>
                  <p className="text-[10px] text-stone-500">
                    +{sp.extra_portions_per_day}/hr ({sp.clearance_window_days} hari)
                  </p>
                </div>

                <div className="bg-white/90 rounded-xl p-2.5 border border-parchment-200">
                  <p className="text-[10px] text-stone-500 uppercase font-semibold flex items-center gap-1">
                    <Tag className="w-3 h-3 text-blue-700" />
                    Promo Aman HPP
                  </p>
                  <p className="font-extrabold text-blue-800 mt-0.5">
                    Diskon {sp.recommended_discount_pct}%
                  </p>
                  <p className="text-[10px] text-stone-500">
                    {formatRupiah(sp.promo_price)} (HPP {formatRupiah(sp.estimated_menu_cogs)})
                  </p>
                </div>
              </div>

              <p className="text-[11px] font-medium text-espresso-800 bg-white/70 rounded-xl px-3 py-2 border border-parchment-200">
                {sp.strategy_summary}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
