import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Minus,
  Plus,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { OpnameAuditDTO, OpnameSuggestionDTO } from '../../types/api';

interface FastStockOpnameProps {
  opnameSuggestions: OpnameSuggestionDTO[];
  recentAudits: OpnameAuditDTO[];
  onSubmitOpname: (
    stocks: Record<string, number>,
    recordedBy: string,
    entryModes: Record<string, string>
  ) => Promise<OpnameAuditDTO[]>;
}

export const FastStockOpname: React.FC<FastStockOpnameProps> = ({
  opnameSuggestions,
  recentAudits,
  onSubmitOpname,
}) => {
  const [stockValues, setStockValues] = useState<Record<string, number>>({});
  const [entryModes, setEntryModes] = useState<Record<string, string>>({});
  const [staffName, setStaffName] = useState('Staf Dapur Closing');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latestSubmitted, setLatestSubmitted] = useState<OpnameAuditDTO[]>([]);

  useEffect(() => {
    const initialStocks: Record<string, number> = {};
    const initialModes: Record<string, string> = {};
    opnameSuggestions.forEach((s) => {
      // Dry stable items default directly to POS theoretical remaining!
      initialStocks[s.ingredient_id] =
        s.weighing_priority === 'AUTO_POS_MINGGUAN'
          ? s.pos_estimated_remaining
          : s.previous_recorded_stock;
      initialModes[s.ingredient_id] = s.entry_mode_default;
    });
    setStockValues(initialStocks);
    setEntryModes(initialModes);
  }, [opnameSuggestions]);

  const handleStep = (id: string, delta: number) => {
    setEntryModes((prev) => ({ ...prev, [id]: 'MANUAL_WEIGHING' }));
    setStockValues((prev) => ({
      ...prev,
      [id]: Math.max(0, Number(((prev[id] ?? 0) + delta).toFixed(2))),
    }));
  };

  const handleManualInput = (id: string, raw: string) => {
    setEntryModes((prev) => ({ ...prev, [id]: 'MANUAL_WEIGHING' }));
    setStockValues((prev) => ({
      ...prev,
      [id]: Math.max(0, parseFloat(raw) || 0),
    }));
  };

  const handleSyncItemToPOS = (s: OpnameSuggestionDTO) => {
    setStockValues((prev) => ({ ...prev, [s.ingredient_id]: s.pos_estimated_remaining }));
    setEntryModes((prev) => ({ ...prev, [s.ingredient_id]: 'AUTO_POS' }));
  };

  const handleSyncDryGoodsToPOS = () => {
    const nextStocks = { ...stockValues };
    const nextModes = { ...entryModes };
    opnameSuggestions.forEach((s) => {
      if (s.weighing_priority === 'AUTO_POS_MINGGUAN') {
        nextStocks[s.ingredient_id] = s.pos_estimated_remaining;
        nextModes[s.ingredient_id] = 'AUTO_POS';
      }
    });
    setStockValues(nextStocks);
    setEntryModes(nextModes);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const audits = await onSubmitOpname(stockValues, staffName, entryModes);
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

  const perishables = opnameSuggestions.filter((s) => s.weighing_priority === 'WAJIB_HARIAN');
  const dryStable = opnameSuggestions.filter((s) => s.weighing_priority === 'AUTO_POS_MINGGUAN');
  const displayedAudits = latestSubmitted.length > 0 ? latestSubmitted : recentAudits;

  const renderOpnameCard = (s: OpnameSuggestionDTO) => {
    const val = stockValues[s.ingredient_id] ?? 0;
    const mode = entryModes[s.ingredient_id] || s.entry_mode_default;
    const isPerishable = s.weighing_priority === 'WAJIB_HARIAN';
    const isFast = s.perishability_tier === 'FAST_PERISHABLE';

    return (
      <div
        key={s.ingredient_id}
        className={`p-4 rounded-2xl border transition-all ${
          isFast
            ? 'border-terracotta-300 bg-terracotta-50/40'
            : isPerishable
              ? 'border-gold-300 bg-gold-50/40'
              : 'border-parchment-200 bg-parchment-50/50'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="font-bold text-sm text-espresso-900">{s.ingredient_name}</h4>
            <p className="text-[11px] text-stone-600 mt-0.5">
              Umur simpan: <strong>{s.shelf_life_days} hr</strong> · Pakai POS hari ini:{' '}
              <strong>
                {s.latest_pos_theoretical_usage} {s.unit}
              </strong>
            </p>
          </div>
          <span
            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase shrink-0 ${
              isFast
                ? 'bg-rose-100 text-rose-900 border border-rose-300'
                : isPerishable
                  ? 'bg-gold-200 text-espresso-950'
                  : 'bg-blue-50 text-blue-800 border border-blue-200'
            }`}
          >
            {isFast ? 'Gampang Basi' : isPerishable ? 'Semi-Perishable' : 'Awet · Auto-POS'}
          </span>
        </div>

        {/* POS Estimation Helper Bar */}
        <div className="mt-2.5 flex items-center justify-between gap-2 bg-white/80 rounded-xl px-2.5 py-1.5 border border-parchment-200 text-[11px]">
          <span className="text-stone-600 flex items-center gap-1">
            <Calculator className="w-3.5 h-3.5 text-terracotta-600 shrink-0" />
            Est. Sisa POS:{' '}
            <strong className="text-espresso-900">
              {s.pos_estimated_remaining} {s.unit}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => handleSyncItemToPOS(s)}
            className="text-[10px] font-bold text-blue-800 hover:underline"
          >
            Ikuti Estimasi POS
          </button>
        </div>

        {/* Stepper Controls */}
        <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-parchment-200">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleStep(s.ingredient_id, -1)}
              className="w-8 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 text-xs font-bold"
            >
              -1
            </button>
            <button
              type="button"
              onClick={() => handleStep(s.ingredient_id, -0.5)}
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
              onChange={(e) => handleManualInput(s.ingredient_id, e.target.value)}
              className="w-20 text-center font-extrabold text-base py-1.5 px-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-gold-400 focus:outline-none"
            />
            <span className="text-xs font-bold text-stone-600 uppercase">{s.unit}</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleStep(s.ingredient_id, 0.5)}
              className="w-8 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 flex items-center justify-center"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleStep(s.ingredient_id, 1)}
              className="w-8 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 text-xs font-bold"
            >
              +1
            </button>
          </div>
        </div>

        <p className="text-[10px] text-stone-500 mt-2 text-right">
          Mode input:{' '}
          <strong className="text-espresso-800">
            {mode === 'AUTO_POS' ? 'Auto-Potong Transaksi POS' : 'Timbangan Fisik Manual'}
          </strong>
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-espresso-900 to-terracotta-900 text-white rounded-3xl p-6 sm:p-8 border border-gold-400/30 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-gold-300 text-xs font-bold uppercase tracking-wider">
              <ClipboardCheck className="w-4 h-4" />
              <span>Hybrid Stock Opname: Transaksi POS + Timbang Fisik</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
              Audit Closing Dapur (&lt; 2 Menit)
            </h2>
            <p className="text-xs text-stone-300 mt-1 max-w-2xl">
              Staf dapur cukup menimbang <strong>{perishables.length} bahan gampang basi</strong>. Bahan kering/awet ({dryStable.length} item) otomatis terisi dari pemotongan transaksi POS &amp; resep BOM!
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

      {/* Hybrid Opname Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-parchment-200 shadow-sm p-6 sm:p-8 space-y-8"
      >
        {/* SECTION 1: PERISHABLES */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-parchment-200">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-terracotta-600" />
              <div>
                <h3 className="text-base font-extrabold text-espresso-900">
                  1. Wajib Timbang Harian — Bahan Gampang Basi &amp; Semi-Perishable ({perishables.length})
                </h3>
                <p className="text-xs text-stone-500">
                  Umur simpan ≤ 21 hari. Timbang fisik saat closing untuk mendeteksi susut, rusak, atau salah takar.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {perishables.map(renderOpnameCard)}
          </div>
        </div>

        {/* SECTION 2: DRY / STABLE */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-parchment-200">
            <div className="flex items-center gap-2">
              <Archive className="w-5 h-5 text-blue-700" />
              <div>
                <h3 className="text-base font-extrabold text-espresso-900">
                  2. Auto-Potong Transaksi POS — Bahan Awet / Kering ({dryStable.length})
                </h3>
                <p className="text-xs text-stone-500">
                  Umur simpan &gt; 21 hari. Otomatis diisi dari perhitungan transaksi kasir × gramasi BOM (cek fisik cukup mingguan).
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSyncDryGoodsToPOS}
              className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold self-start"
            >
              Reset Semua Bahan Awet ke Estimasi POS
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dryStable.map(renderOpnameCard)}
          </div>
        </div>

        <div className="pt-5 border-t border-parchment-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-stone-500">
            Saat disimpan, backend mengaudit selisih fisik vs teoritis BOM dan memperbarui rencana belanja esok hari.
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
                <th className="py-3 px-3 text-right">Input Sisa</th>
                <th className="py-3 px-3 text-right">Selisih (%)</th>
                <th className="py-3 px-3 text-right">Potensi Rugi</th>
                <th className="py-3 px-4 text-center">Status Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-parchment-100">
              {displayedAudits.map((a, idx) => (
                <tr key={`${a.date}-${a.ingredient_id}-${idx}`} className="hover:bg-parchment-50">
                  <td className="py-3 px-4 font-mono text-[11px]">{a.date}</td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-espresso-900">{a.ingredient_name}</p>
                    {a.entry_mode && (
                      <span className="text-[10px] text-stone-400">
                        {a.entry_mode === 'AUTO_POS' ? 'Auto-POS' : 'Timbang Fisik'}
                      </span>
                    )}
                  </td>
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
