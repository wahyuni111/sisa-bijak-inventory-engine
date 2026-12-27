import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Minus,
  Plus,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { IngredientDTO, OpnameAuditDTO } from '../../types/api';

interface FastStockOpnameProps {
  ingredients: IngredientDTO[];
  recentAudits: OpnameAuditDTO[];
  onSubmitOpname: (
    stocks: Record<string, number>,
    recordedBy: string
  ) => Promise<OpnameAuditDTO[]>;
}

export const FastStockOpname: React.FC<FastStockOpnameProps> = ({
  ingredients,
  recentAudits,
  onSubmitOpname,
}) => {
  const [stockValues, setStockValues] = useState<Record<string, number>>({});
  const [staffName, setStaffName] = useState('Staf Dapur Closing');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latestSubmitted, setLatestSubmitted] = useState<OpnameAuditDTO[]>([]);

  useEffect(() => {
    const initial: Record<string, number> = {};
    ingredients.forEach((ing) => {
      initial[ing.id] = ing.current_stock;
    });
    setStockValues(initial);
  }, [ingredients]);

  const handleStep = (id: string, delta: number) => {
    setStockValues((prev) => ({
      ...prev,
      [id]: Math.max(0, Number(((prev[id] ?? 0) + delta).toFixed(2))),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const audits = await onSubmitOpname(stockValues, staffName);
      setLatestSubmitted(audits);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const displayedAudits = latestSubmitted.length > 0 ? latestSubmitted : recentAudits;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-espresso-900 to-terracotta-900 text-white rounded-3xl p-6 sm:p-8 border border-gold-400/30 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-gold-300 text-xs font-bold uppercase tracking-wider">
              <ClipboardCheck className="w-4 h-4" />
              <span>Audit Sisa Pangan & Closing Stock Opname</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
              Input Timbangan Fisik & Deteksi Selisih BOM Dapur
            </h2>
            <p className="text-xs text-stone-300 mt-1 max-w-2xl">
              Sistem membandingkan sisa stok fisik terhadap pemakaian teoritis berdasarkan POS dan resep BOM untuk mendeteksi kebocoran atau pemborosan tak wajar.
            </p>
          </div>
          <div className="bg-espresso-800/80 px-4 py-2.5 rounded-2xl border border-gold-400/20">
            <label className="text-[10px] uppercase font-bold text-stone-400 block">
              Petugas Pencatat
            </label>
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="bg-transparent text-xs font-bold text-white focus:outline-none border-b border-gold-400/40 pb-0.5"
            />
          </div>
        </div>
      </div>

      {/* Form Input */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-parchment-200 shadow-sm p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ingredients.map((ing) => {
            const val = stockValues[ing.id] ?? 0;
            const isLow = val <= ing.safety_stock;
            return (
              <div
                key={ing.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isLow ? 'border-rose-300 bg-rose-50/40' : 'border-parchment-200 bg-parchment-50/40'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-espresso-900">{ing.name}</h4>
                    <p className="text-xs text-stone-500">
                      Stok Tercatat Sebelumnya: {ing.current_stock} {ing.unit}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      isLow ? 'bg-rose-100 text-rose-800' : 'bg-gold-100 text-gold-900'
                    }`}
                  >
                    {isLow ? 'Di Bawah Buffer' : 'Buffer Cukup'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-parchment-200">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleStep(ing.id, -1)}
                      className="w-8 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 text-xs font-bold"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStep(ing.id, -0.5)}
                      className="w-8 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={val}
                      onChange={(e) =>
                        setStockValues((prev) => ({
                          ...prev,
                          [ing.id]: Math.max(0, parseFloat(e.target.value) || 0),
                        }))
                      }
                      className="w-20 text-center font-extrabold text-base py-1.5 px-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-gold-400 focus:outline-none"
                    />
                    <span className="text-xs font-bold text-stone-600 uppercase">{ing.unit}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleStep(ing.id, 0.5)}
                      className="w-8 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStep(ing.id, 1)}
                      className="w-8 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 text-xs font-bold"
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-5 border-t border-parchment-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-stone-500">
            Menyimpan hasil opname akan mengaudit selisih BOM & menjalankan ulang seluruh klasifikasi stok di Backend.
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3 rounded-2xl bg-gradient-to-r from-gold-400 to-terracotta-500 text-espresso-950 font-extrabold text-sm shadow-gold-glow hover:opacity-95 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{isSubmitting ? 'Mengaudit & Menyimpan...' : 'Simpan Opname & Audit Selisih'}</span>
          </button>
        </div>
      </form>

      {/* Audit Variance Results */}
      <div className="bg-white rounded-3xl border border-parchment-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-parchment-100">
          <h3 className="text-base font-bold text-espresso-900">
            Log Audit Selisih Dapur (Teoritis BOM vs Fisik Opname)
          </h3>
          <p className="text-xs text-stone-500">
            Selisih ≥ 15% ditandai sebagai ANOMALY_LEAKAGE untuk investigasi takaran / penyusutan.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-600">
            <thead className="bg-parchment-100 text-[11px] font-bold text-espresso-900 uppercase">
              <tr>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Bahan Baku</th>
                <th className="py-3 px-3 text-right">Pakai Teoritis</th>
                <th className="py-3 px-3 text-right">Ekspektasi Sisa</th>
                <th className="py-3 px-3 text-right">Fisik Aktual</th>
                <th className="py-3 px-3 text-right">Selisih (%)</th>
                <th className="py-3 px-3 text-right">Potensi Rugi</th>
                <th className="py-3 px-4 text-center">Status Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-parchment-100">
              {displayedAudits.map((a, idx) => (
                <tr key={`${a.date}-${a.ingredient_id}-${idx}`} className="hover:bg-parchment-50">
                  <td className="py-3 px-4 font-mono text-[11px]">{a.date}</td>
                  <td className="py-3 px-4 font-bold text-espresso-900">{a.ingredient_name}</td>
                  <td className="py-3 px-3 text-right">
                    {a.theoretical_usage} {a.unit}
                  </td>
                  <td className="py-3 px-3 text-right">
                    {a.expected_closing} {a.unit}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-espresso-900">
                    {a.actual_remaining} {a.unit}
                  </td>
                  <td className="py-3 px-3 text-right font-bold">
                    {a.variance_pct > 0 ? `+${a.variance_pct}%` : `${a.variance_pct}%`}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-rose-700">
                    {a.shrinkage_loss_rp > 0 ? formatRupiah(a.shrinkage_loss_rp) : '-'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {a.audit_status === 'ANOMALY_LEAKAGE' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-700 text-white">
                        <ShieldAlert className="w-3 h-3" /> ANOMALY LEAKAGE
                      </span>
                    ) : a.audit_status === 'WARNING_DRIFT' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gold-200 text-espresso-900">
                        <AlertTriangle className="w-3 h-3" /> WARNING DRIFT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                        <CheckCircle2 className="w-3 h-3" /> NORMAL
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
