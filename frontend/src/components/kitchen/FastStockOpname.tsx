import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Minus,
  Pencil,
  Plus,
  PlusCircle,
  Save,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import {
  IngredientDTO,
  IngredientPayload,
  OpnameAuditDTO,
  OpnameSuggestionDTO,
} from '../../types/api';

interface FastStockOpnameProps {
  ingredients: IngredientDTO[];
  opnameSuggestions: OpnameSuggestionDTO[];
  recentAudits: OpnameAuditDTO[];
  onSubmitOpname: (
    stocks: Record<string, number>,
    recordedBy: string,
    entryModes: Record<string, string>
  ) => Promise<OpnameAuditDTO[]>;
  onAddIngredient: (payload: IngredientPayload) => Promise<void>;
  onUpdateIngredient: (ingredientId: string, payload: IngredientPayload) => Promise<void>;
}

type InventorySubTab = 'closing' | 'manage';

const AVAILABLE_UNITS = ['kg', 'gram', 'liter', 'ml', 'pcs', 'butir'];

export const FastStockOpname: React.FC<FastStockOpnameProps> = ({
  ingredients,
  opnameSuggestions,
  recentAudits,
  onSubmitOpname,
  onAddIngredient,
  onUpdateIngredient,
}) => {
  const [subTab, setSubTab] = useState<InventorySubTab>('closing');
  const [stockValues, setStockValues] = useState<Record<string, number>>({});
  const [entryModes, setEntryModes] = useState<Record<string, string>>({});
  const [staffName, setStaffName] = useState('Kepala Toko / Staf Dapur');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [latestSubmitted, setLatestSubmitted] = useState<OpnameAuditDTO[]>([]);

  // Ingredient Add/Edit State
  const [editingIngId, setEditingIngId] = useState<string | null>(null);
  const [ingForm, setIngForm] = useState<IngredientPayload>({
    name: '',
    unit: 'kg',
    cost_per_unit: 25000,
    safety_stock: 2,
    current_stock: 5,
    shelf_life_days: 4,
    category: 'perishable',
  });
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    const initialStocks: Record<string, number> = {};
    const initialModes: Record<string, string> = {};
    opnameSuggestions.forEach((s) => {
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

  const handleSubmitOpname = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSaveNotice(null);
    try {
      const audits = await onSubmitOpname(stockValues, staffName, entryModes);
      setLatestSubmitted(audits);
      setSaveNotice('Stok fisik berhasil disimpan & daftar belanja langsung diperbarui.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEditIngredient = (ing: IngredientDTO) => {
    setEditingIngId(ing.id);
    setShowAddForm(false);
    setIngForm({
      name: ing.name,
      unit: ing.unit,
      cost_per_unit: ing.cost_per_unit,
      safety_stock: ing.safety_stock,
      current_stock: ing.current_stock,
      shelf_life_days: ing.shelf_life_days,
      category: ing.category,
    });
  };

  const handleUnitChangeInForm = (newUnit: string) => {
    const oldUnit = ingForm.unit.toLowerCase();
    const target = newUnit.toLowerCase();
    let factor = 1;
    if ((oldUnit === 'kg' && target === 'gram') || (oldUnit === 'liter' && target === 'ml')) {
      factor = 1000;
    } else if ((oldUnit === 'gram' && target === 'kg') || (oldUnit === 'ml' && target === 'liter')) {
      factor = 0.001;
    }

    setIngForm((prev) => ({
      ...prev,
      unit: newUnit,
      current_stock: Number((prev.current_stock * factor).toFixed(2)),
      safety_stock: Number((prev.safety_stock * factor).toFixed(2)),
      cost_per_unit: Number((prev.cost_per_unit / factor).toFixed(2)),
    }));
  };

  const handleSaveIngredientForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSaveNotice(null);
    try {
      if (editingIngId) {
        await onUpdateIngredient(editingIngId, ingForm);
        setSaveNotice(`Takaran dan data "${ingForm.name}" berhasil diperbarui.`);
        setEditingIngId(null);
      } else {
        await onAddIngredient(ingForm);
        setSaveNotice(`Bahan baru "${ingForm.name}" berhasil ditambahkan ke daftar stok.`);
        setShowAddForm(false);
      }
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
    const stepBig = s.unit === 'gram' || s.unit === 'ml' ? 100 : 1;
    const stepSmall = s.unit === 'gram' || s.unit === 'ml' ? 50 : 0.5;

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
              Daya tahan: <strong>{s.shelf_life_days} hari</strong> · Terpakai hari ini:{' '}
              <strong>
                {s.latest_pos_theoretical_usage} {s.unit}
              </strong>
            </p>
          </div>
          <span
            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
              isFast
                ? 'bg-rose-100 text-rose-900 border border-rose-300'
                : isPerishable
                  ? 'bg-gold-200 text-espresso-950'
                  : 'bg-blue-50 text-blue-800 border border-blue-200'
            }`}
          >
            {isFast ? 'Gampang Basi' : isPerishable ? 'Segar (Sedang)' : 'Awet / Kering'}
          </span>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 bg-white/85 rounded-xl px-2.5 py-1.5 border border-parchment-200 text-[11px]">
          <span className="text-stone-600 flex items-center gap-1">
            <Calculator className="w-3.5 h-3.5 text-terracotta-600 shrink-0" />
            Perkiraan Sisa dari Penjualan:{' '}
            <strong className="text-espresso-900">
              {s.pos_estimated_remaining} {s.unit}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => handleSyncItemToPOS(s)}
            className="text-[10px] font-bold text-blue-800 hover:underline"
          >
            Samakan
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-parchment-200">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleStep(s.ingredient_id, -stepBig)}
              className="px-2 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 text-xs font-bold"
            >
              -{stepBig}
            </button>
            <button
              type="button"
              onClick={() => handleStep(s.ingredient_id, -stepSmall)}
              className="w-8 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 flex items-center justify-center"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="number"
              step="any"
              min="0"
              value={val}
              onChange={(e) => handleManualInput(s.ingredient_id, e.target.value)}
              className="w-24 text-center font-extrabold text-base py-1.5 px-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-gold-400 focus:outline-none"
            />
            <span className="text-xs font-bold text-stone-600 uppercase">{s.unit}</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleStep(s.ingredient_id, stepSmall)}
              className="w-8 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 flex items-center justify-center"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleStep(s.ingredient_id, stepBig)}
              className="px-2 h-8 rounded-xl bg-parchment-200 hover:bg-stone-300 text-xs font-bold"
            >
              +{stepBig}
            </button>
          </div>
        </div>

        <p className="text-[10px] text-stone-500 mt-2 text-right">
          Sumber data:{' '}
          <strong className="text-espresso-800">
            {mode === 'AUTO_POS' ? 'Otomatis dari Penjualan' : 'Hasil Timbang Dapur'}
          </strong>
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Banner + Sub-Tabs */}
      <div className="bg-gradient-to-r from-espresso-900 to-terracotta-900 text-white rounded-3xl p-6 border border-gold-400/30 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-gold-300 text-xs font-bold uppercase tracking-wider">
              <ClipboardCheck className="w-4 h-4" />
              <span>Input Stok Dapur &amp; Atur Takaran Bahan</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
              Catat Sisa Bahan Harian &amp; Sesuaikan Satuan Takaran
            </h2>
            <p className="text-xs text-stone-300 mt-1 max-w-2xl">
              Pilih tab di bawah untuk mencatat sisa bahan saat tutup toko, atau menambah bahan baru dan mengubah takarannya (kg, gram, liter, ml, pcs).
            </p>
          </div>

          <div className="bg-espresso-800/80 px-4 py-2.5 rounded-2xl border border-gold-400/20">
            <label className="text-[10px] uppercase font-bold text-stone-400 block">
              Nama Pencatat
            </label>
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="bg-transparent text-xs font-bold text-white focus:outline-none border-b border-gold-400/40 pb-0.5"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={() => setSubTab('closing')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subTab === 'closing'
                ? 'bg-gold-400 text-espresso-950'
                : 'bg-espresso-800 text-stone-200 hover:bg-stone-700'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Cek Stok Tutup Toko</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('manage')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subTab === 'manage'
                ? 'bg-gold-400 text-espresso-950'
                : 'bg-espresso-800 text-stone-200 hover:bg-stone-700'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Atur Bahan &amp; Takaran (kg / liter / ml)</span>
          </button>
        </div>
      </div>

      {/* Inline Kitchen Guide Box */}
      <div className="bg-gold-50 border border-gold-300 rounded-2xl p-4 flex items-start gap-3 text-xs text-espresso-900">
        <BookOpen className="w-5 h-5 text-terracotta-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-extrabold">Panduan Praktis untuk Staf Toko &amp; Dapur:</p>
          <ul className="list-disc list-inside space-y-0.5 text-stone-700">
            <li>
              <strong>Bahan Gampang Basi</strong> (seperti susu segar, krim, daging, sayur) wajib ditimbang setiap malam sebelum toko tutup agar ketahuan kalau ada yang rusak atau tumpah.
            </li>
            <li>
              <strong>Bahan Awet / Kering</strong> (biji kopi, sirup, tepung, gula) tidak wajib ditimbang setiap hari karena sudah terpotong otomatis dari nota penjualan — cukup dicek seminggu sekali.
            </li>
            <li>
              Jika di toko Anda lebih nyaman memakai <strong>gram</strong> atau <strong>ml</strong> alih-alih kg/liter, buka tab <strong>Atur Bahan &amp; Takaran</strong> untuk mengubah satuannya secara otomatis.
            </li>
          </ul>
        </div>
      </div>

      {saveNotice && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* SUB-TAB 1: CLOSING STOCK OPNAME */}
      {subTab === 'closing' && (
        <>
          <form
            onSubmit={handleSubmitOpname}
            className="bg-white rounded-3xl border border-parchment-200 shadow-sm p-6 sm:p-8 space-y-8"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-parchment-200">
                <Clock className="w-5 h-5 text-terracotta-600" />
                <div>
                  <h3 className="text-base font-extrabold text-espresso-900">
                    1. Bahan Gampang Basi — Wajib Timbang Harian ({perishables.length})
                  </h3>
                  <p className="text-xs text-stone-500">
                    Masukkan hasil timbangan sisa bahan di kulkas atau meja dapur saat tutup toko.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {perishables.map(renderOpnameCard)}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-parchment-200">
                <div className="flex items-center gap-2">
                  <Archive className="w-5 h-5 text-blue-700" />
                  <div>
                    <h3 className="text-base font-extrabold text-espresso-900">
                      2. Bahan Awet / Kering — Otomatis dari Penjualan ({dryStable.length})
                    </h3>
                    <p className="text-xs text-stone-500">
                      Sudah terisi otomatis berdasarkan porsi yang terjual hari ini. Ubah hanya jika baru mengecek fisik gudang.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSyncDryGoodsToPOS}
                  className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold self-start"
                >
                  Samakan Semua Bahan Awet ke Catatan Penjualan
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {dryStable.map(renderOpnameCard)}
              </div>
            </div>

            <div className="pt-5 border-t border-parchment-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-stone-500">
                Setelah disimpan, sistem langsung mencocokkan selisih dapur dan memperbarui daftar belanja.
              </p>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3 rounded-2xl bg-gradient-to-r from-gold-400 to-terracotta-500 text-espresso-950 font-extrabold text-sm shadow-gold-glow hover:opacity-95 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Sisa Stok Hari Ini'}</span>
              </button>
            </div>
          </form>

          {/* Variance Audit Log */}
          <div className="bg-white rounded-3xl border border-parchment-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-parchment-100">
              <h3 className="text-base font-bold text-espresso-900">
                Catatan Selisih Bahan Dapur (Fisik vs Catatan Penjualan)
              </h3>
              <p className="text-xs text-stone-500">
                Jika sisa fisik jauh lebih sedikit daripada yang seharusnya tersisa, sistem memberi tanda untuk dicek ulang.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-stone-600">
                <thead className="bg-parchment-100 text-[11px] font-bold text-espresso-900 uppercase">
                  <tr>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Bahan Baku</th>
                    <th className="py-3 px-3 text-right">Pakai Sesuai Nota</th>
                    <th className="py-3 px-3 text-right">Seharusnya Tersisa</th>
                    <th className="py-3 px-3 text-right">Hasil Input</th>
                    <th className="py-3 px-3 text-right">Selisih</th>
                    <th className="py-3 px-3 text-right">Potensi Rugi</th>
                    <th className="py-3 px-4 text-center">Kondisi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-parchment-100">
                  {displayedAudits.map((a, idx) => (
                    <tr key={`${a.date}-${a.ingredient_id}-${idx}`} className="hover:bg-parchment-50">
                      <td className="py-3 px-4 font-mono text-[11px]">{a.date}</td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-espresso-900">{a.ingredient_name}</p>
                        <span className="text-[10px] text-stone-400">
                          {a.entry_mode === 'AUTO_POS' ? 'Otomatis Penjualan' : 'Timbang Manual'}
                        </span>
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
                            <ShieldAlert className="w-3 h-3" /> Selisih Besar
                          </span>
                        ) : a.audit_status === 'WARNING_DRIFT' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gold-200 text-espresso-900">
                            <AlertTriangle className="w-3 h-3" /> Selisih Kecil
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                            <CheckCircle2 className="w-3 h-3" /> Sesuai Catatan
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* SUB-TAB 2: MANAGE INGREDIENTS & UNIT ADJUSTMENT */}
      {subTab === 'manage' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-parchment-200 shadow-sm">
            <div>
              <h3 className="text-base font-extrabold text-espresso-900">
                Daftar Bahan Baku &amp; Pengaturan Satuan Takaran
              </h3>
              <p className="text-xs text-stone-500">
                Ubah satuan (misal kg ke gram atau liter ke ml), perbarui harga beli, atau tambah bahan baku baru secara manual.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingIngId(null);
                setShowAddForm(!showAddForm);
                setIngForm({
                  name: '',
                  unit: 'kg',
                  cost_per_unit: 25000,
                  safety_stock: 2,
                  current_stock: 5,
                  shelf_life_days: 4,
                  category: 'perishable',
                });
              }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white text-xs font-bold self-start"
            >
              <PlusCircle className="w-4 h-4 text-gold-400" />
              <span>Tambah Bahan Baru</span>
            </button>
          </div>

          {/* Add / Edit Form */}
          {(showAddForm || editingIngId) && (
            <form
              onSubmit={handleSaveIngredientForm}
              className="bg-white rounded-3xl border border-gold-300 p-6 shadow-md space-y-4"
            >
              <div className="flex items-center justify-between pb-2 border-b border-parchment-100">
                <h4 className="font-extrabold text-sm text-espresso-900">
                  {editingIngId ? `Ubah Takaran & Info: ${ingForm.name}` : 'Tambah Bahan Baku Baru'}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setEditingIngId(null);
                    setShowAddForm(false);
                  }}
                  className="text-xs font-bold text-stone-500 hover:text-espresso-900"
                >
                  Batal
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="font-bold text-espresso-900 block mb-1">Nama Bahan Baku</label>
                  <input
                    required
                    type="text"
                    value={ingForm.name}
                    onChange={(e) => setIngForm({ ...ingForm, name: e.target.value })}
                    placeholder="Contoh: Susu Segar / Tepung Terigu"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-parchment-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
                  />
                </div>

                <div>
                  <label className="font-bold text-espresso-900 block mb-1">
                    Satuan Takaran (Otomatis Konversi kg↔gram / liter↔ml)
                  </label>
                  <select
                    value={ingForm.unit}
                    onChange={(e) => handleUnitChangeInForm(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-parchment-50 font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
                  >
                    {AVAILABLE_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-espresso-900 block mb-1">
                    Stok di Gudang Saat Ini ({ingForm.unit})
                  </label>
                  <input
                    required
                    type="number"
                    step="any"
                    min="0"
                    value={ingForm.current_stock}
                    onChange={(e) =>
                      setIngForm({ ...ingForm, current_stock: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-parchment-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
                  />
                </div>

                <div>
                  <label className="font-bold text-espresso-900 block mb-1">
                    Cadangan Aman Minimum ({ingForm.unit})
                  </label>
                  <input
                    required
                    type="number"
                    step="any"
                    min="0"
                    value={ingForm.safety_stock}
                    onChange={(e) =>
                      setIngForm({ ...ingForm, safety_stock: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-parchment-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
                  />
                </div>

                <div>
                  <label className="font-bold text-espresso-900 block mb-1">
                    Harga Beli per 1 {ingForm.unit} (Rp)
                  </label>
                  <input
                    required
                    type="number"
                    step="any"
                    min="0"
                    value={ingForm.cost_per_unit}
                    onChange={(e) =>
                      setIngForm({ ...ingForm, cost_per_unit: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-parchment-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
                  />
                </div>

                <div>
                  <label className="font-bold text-espresso-900 block mb-1">
                    Daya Tahan Simpan (Hari)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="365"
                    value={ingForm.shelf_life_days}
                    onChange={(e) => {
                      const days = parseInt(e.target.value, 10) || 1;
                      setIngForm({
                        ...ingForm,
                        shelf_life_days: days,
                        category: days <= 7 ? 'perishable' : days <= 21 ? 'dairy' : 'dry',
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-parchment-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-terracotta-500 text-espresso-950 font-extrabold text-xs shadow-sm"
                >
                  {isSubmitting ? 'Menyimpan...' : editingIngId ? 'Simpan Perubahan Takaran' : 'Tambahkan Bahan'}
                </button>
              </div>
            </form>
          )}

          {/* Ingredient List Table */}
          <div className="bg-white rounded-3xl border border-parchment-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-stone-600">
                <thead className="bg-parchment-100 text-[11px] font-bold text-espresso-900 uppercase">
                  <tr>
                    <th className="py-3 px-4">Nama Bahan Baku</th>
                    <th className="py-3 px-3 text-center">Satuan</th>
                    <th className="py-3 px-3 text-right">Stok Saat Ini</th>
                    <th className="py-3 px-3 text-right">Cadangan Aman</th>
                    <th className="py-3 px-3 text-right">Harga per Satuan</th>
                    <th className="py-3 px-3 text-center">Daya Tahan</th>
                    <th className="py-3 px-4 text-center">Atur</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-parchment-100">
                  {ingredients.map((ing) => (
                    <tr key={ing.id} className="hover:bg-parchment-50">
                      <td className="py-3.5 px-4 font-bold text-espresso-900">{ing.name}</td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-lg bg-parchment-100 font-bold text-espresso-900 uppercase">
                          {ing.unit}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold">
                        {ing.current_stock} {ing.unit}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        {ing.safety_stock} {ing.unit}
                      </td>
                      <td className="py-3.5 px-3 text-right">{formatRupiah(ing.cost_per_unit)}</td>
                      <td className="py-3.5 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ing.shelf_life_days <= 5
                              ? 'bg-rose-100 text-rose-900'
                              : ing.shelf_life_days <= 21
                                ? 'bg-gold-100 text-gold-900'
                                : 'bg-blue-50 text-blue-800'
                          }`}
                        >
                          {ing.shelf_life_days} hari
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => startEditIngredient(ing)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-parchment-100 hover:bg-gold-200 text-espresso-900 font-bold"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit Takaran</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
