import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Calendar,
  CheckCircle2,
  Flame,
  Lock,
  Minus,
  PackageMinus,
  Plus,
  RotateCcw,
  Save,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  DailySalesHistoryItemDTO,
  EditableSalesHistoryResponse,
  IngredientDTO,
  MenuDTO,
  MenuForecastDTO,
  RecipeBOMDTO,
  SalesSimulationPayload,
  SalesSimulationSummaryDTO,
  SimulationDTO,
} from '../../types/api';

interface SalesSimulationViewProps {
  menus: MenuDTO[];
  ingredients: IngredientDTO[];
  boms: RecipeBOMDTO[];
  menuForecasts: MenuForecastDTO[];
  simulation: SimulationDTO;
  salesHistory: EditableSalesHistoryResponse | null;
  onSubmitSales: (payload: SalesSimulationPayload) => Promise<SalesSimulationSummaryDTO>;
  onNavigateToProcurement: () => void;
  onNavigateToTrends: () => void;
}

const formatRupiah = (val: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val);

const formatShortDate = (iso: string) => {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
  return `${parseInt(parts[2], 10)} ${months[mIdx]}`;
};

export const SalesSimulationView: React.FC<SalesSimulationViewProps> = ({
  menus,
  ingredients,
  boms,
  menuForecasts,
  simulation,
  salesHistory,
  onSubmitSales,
  onNavigateToProcurement,
  onNavigateToTrends,
}) => {
  const [historyRange, setHistoryRange] = useState<7 | 30>(7);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [portions, setPortions] = useState<Record<string, number>>({});
  const [isHoliday, setIsHoliday] = useState<boolean>(false);
  const [promoActive, setPromoActive] = useState<boolean>(false);
  const [deductStock, setDeductStock] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<SalesSimulationSummaryDTO | null>(null);

  const historyMap = useMemo(() => {
    const map: Record<string, DailySalesHistoryItemDTO> = {};
    (salesHistory?.history ?? []).forEach((item) => {
      map[item.date] = item;
    });
    return map;
  }, [salesHistory]);

  const visibleHistory = useMemo(
    () => (salesHistory?.history ?? []).slice(0, historyRange),
    [salesHistory, historyRange]
  );

  const forecastMap = useMemo(() => {
    const map: Record<string, MenuForecastDTO> = {};
    menuForecasts.forEach((f) => {
      map[f.menu_id] = f;
    });
    return map;
  }, [menuForecasts]);

  const ingredientMap = useMemo(() => {
    const map: Record<string, IngredientDTO> = {};
    ingredients.forEach((ing) => {
      map[ing.id] = ing;
    });
    return map;
  }, [ingredients]);

  const bomsByMenu = useMemo(() => {
    const map: Record<string, RecipeBOMDTO[]> = {};
    boms.forEach((b) => {
      if (!map[b.menu_id]) map[b.menu_id] = [];
      map[b.menu_id].push(b);
    });
    return map;
  }, [boms]);

  // Initialize selectedDate to today when salesHistory loads or changes store
  useEffect(() => {
    if (!salesHistory) return;
    setSelectedDate((prev) => {
      if (prev && historyMap[prev]) return prev;
      return salesHistory.today;
    });
  }, [salesHistory, historyMap]);

  // Populate menu portions from the saved record of the selected date
  useEffect(() => {
    if (!selectedDate) return;
    const rec = historyMap[selectedDate];
    const next: Record<string, number> = {};
    menus.forEach((m) => {
      next[m.id] = rec?.menu_sales?.[m.id] ?? 0;
    });
    setPortions(next);
    setIsHoliday(rec?.is_holiday ?? false);
    setPromoActive(rec?.promo_active ?? false);
    setErrorMsg(null);
  }, [selectedDate, historyMap, menus]);

  const activeRecord = selectedDate ? historyMap[selectedDate] : undefined;

  const handleSelectDate = (dateStr: string) => {
    if (!salesHistory) return;
    if (dateStr > salesHistory.max_editable_date) {
      setErrorMsg(
        `Tanggal ${dateStr} adalah tanggal masa depan (masih prediksi AI) sehingga tidak dapat diedit.`
      );
      return;
    }
    if (dateStr < salesHistory.min_editable_date) {
      setErrorMsg(
        `Hanya catatan penjualan 30 hari terakhir (${salesHistory.min_editable_date} s/d ${salesHistory.max_editable_date}) yang dapat diedit.`
      );
      return;
    }
    setErrorMsg(null);
    setSelectedDate(dateStr);
  };

  const setMenuQty = (menuId: string, value: number) => {
    setErrorMsg(null);
    setPortions((prev) => ({
      ...prev,
      [menuId]: Math.max(0, Math.floor(Number.isFinite(value) ? value : 0)),
    }));
  };

  const stepMenuQty = (menuId: string, delta: number) => {
    setErrorMsg(null);
    setPortions((prev) => ({
      ...prev,
      [menuId]: Math.max(0, (prev[menuId] ?? 0) + delta),
    }));
  };

  const applyPreset = (multiplier: number) => {
    setErrorMsg(null);
    const next: Record<string, number> = {};
    menus.forEach((m) => {
      const base = forecastMap[m.id]?.predicted_portions ?? m.base_demand;
      next[m.id] = multiplier === 0 ? 0 : Math.max(1, Math.round(base * multiplier));
    });
    setPortions(next);
  };

  const restoreSavedForDate = () => {
    if (!activeRecord) return;
    setErrorMsg(null);
    const next: Record<string, number> = {};
    menus.forEach((m) => {
      next[m.id] = activeRecord.menu_sales[m.id] ?? 0;
    });
    setPortions(next);
    setIsHoliday(activeRecord.is_holiday);
    setPromoActive(activeRecord.promo_active);
  };

  // Live Reverse-BOM preview (both full-day totals and exact delta vs saved record)
  const preview = useMemo(() => {
    let totalPortions = 0;
    let prevTotalPortions = 0;
    let totalRevenue = 0;
    let prevRevenue = 0;
    let hasChanges = false;

    const totalUsageByIng: Record<string, number> = {};
    const deltaUsageByIng: Record<string, number> = {};

    menus.forEach((m) => {
      const qty = portions[m.id] ?? 0;
      const oldQty = activeRecord?.menu_sales?.[m.id] ?? 0;
      const delta = qty - oldQty;
      if (delta !== 0) hasChanges = true;

      totalPortions += qty;
      prevTotalPortions += oldQty;
      totalRevenue += qty * m.price;
      prevRevenue += oldQty * m.price;

      (bomsByMenu[m.id] ?? []).forEach((bom) => {
        if (qty > 0) {
          totalUsageByIng[bom.ingredient_id] =
            (totalUsageByIng[bom.ingredient_id] ?? 0) + qty * bom.quantity_per_portion;
        }
        if (delta !== 0) {
          deltaUsageByIng[bom.ingredient_id] =
            (deltaUsageByIng[bom.ingredient_id] ?? 0) + delta * bom.quantity_per_portion;
        }
      });
    });

    if (
      activeRecord &&
      (isHoliday !== activeRecord.is_holiday || promoActive !== activeRecord.promo_active)
    ) {
      hasChanges = true;
    }

    let totalCogs = 0;
    const deductions = ingredients
      .map((ing) => {
        const usedQty = Number((totalUsageByIng[ing.id] ?? 0).toFixed(2));
        const deltaUsedQty = Number((deltaUsageByIng[ing.id] ?? 0).toFixed(2));
        const stockBefore = Number(ing.current_stock.toFixed(2));
        const stockAfter = deductStock
          ? Number(Math.max(0, stockBefore - deltaUsedQty).toFixed(2))
          : stockBefore;
        const shortfall =
          deltaUsedQty > 0 ? Number(Math.max(0, deltaUsedQty - stockBefore).toFixed(2)) : 0;
        const usedCost = Math.round(usedQty * ing.cost_per_unit);
        totalCogs += usedCost;

        return {
          ingredient_id: ing.id,
          ingredient_name: ing.name,
          unit: ing.unit,
          stock_before: stockBefore,
          used_qty: usedQty,
          delta_used_qty: deltaUsedQty,
          stock_after: stockAfter,
          shortfall_qty: shortfall,
          used_cost_rp: usedCost,
          safety_stock: Number(ing.safety_stock.toFixed(2)),
          is_low_after: stockAfter <= ing.safety_stock,
        };
      })
      .filter((item) => item.delta_used_qty !== 0 || item.used_qty > 0)
      .sort(
        (a, b) =>
          Math.abs(b.delta_used_qty) - Math.abs(a.delta_used_qty) || b.used_cost_rp - a.used_cost_rp
      );

    const shortfallCount = deductions.filter((d) => d.shortfall_qty > 0).length;

    return {
      totalPortions,
      prevTotalPortions,
      deltaPortions: totalPortions - prevTotalPortions,
      totalRevenue,
      prevRevenue,
      totalCogs,
      grossProfit: totalRevenue - totalCogs,
      deductions,
      shortfallCount,
      hasChanges,
    };
  }, [menus, ingredients, bomsByMenu, portions, activeRecord, deductStock, isHoliday, promoActive]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !salesHistory) return;

    if (selectedDate > salesHistory.max_editable_date) {
      setErrorMsg('Tanggal masa depan (prediksi) tidak dapat diedit.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const summary = await onSubmitSales({
        sales: portions,
        sale_date: selectedDate,
        rainfall_mm: activeRecord?.rainfall_mm ?? simulation.rainfall_mm,
        temperature_c: activeRecord?.temperature_c ?? simulation.temperature_c,
        is_holiday: isHoliday,
        promo_active: promoActive,
        deduct_stock: deductStock,
        horizon_days: simulation.horizon_days,
      });
      setLastResult(summary);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan perubahan penjualan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-espresso-900 text-white rounded-3xl p-6 sm:p-7 border border-gold-400/25 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-400/15 border border-gold-400/30 text-gold-300 text-[11px] font-bold">
              <Calculator className="w-3.5 h-3.5" />
              <span>Catat &amp; Edit Penjualan Harian (Hari Ini &amp; Riwayat Sebelumnya)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Simulasi &amp; Edit Penjualan Harian
            </h2>
            <p className="text-xs text-stone-300 max-w-2xl leading-relaxed">
              Pilih tanggal <strong>hari ini</strong> atau <strong>hari-hari sebelumnya</strong>{' '}
              (hingga 30 hari ke belakang) untuk melihat atau mengedit jumlah porsi terjual.
              Tanggal <strong>besok ke depan terkunci</strong> karena masih berupa prediksi.
              Selisih perubahan otomatis menyesuaikan stok gudang &amp; grafik tren.
            </p>
          </div>

          {/* History Window Switcher: 7 Hari vs 30 Hari */}
          <div className="flex items-center gap-1.5 bg-espresso-950/70 p-1 rounded-xl border border-stone-700 self-start">
            <span className="text-[11px] text-stone-400 font-semibold px-2">Tampilkan:</span>
            <button
              type="button"
              onClick={() => setHistoryRange(7)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                historyRange === 7
                  ? 'bg-gold-400 text-espresso-950'
                  : 'text-stone-300 hover:text-white hover:bg-espresso-800'
              }`}
            >
              7 Hari Terakhir
            </button>
            <button
              type="button"
              onClick={() => setHistoryRange(30)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                historyRange === 30
                  ? 'bg-gold-400 text-espresso-950'
                  : 'text-stone-300 hover:text-white hover:bg-espresso-800'
              }`}
            >
              1 Bulan (30 Hari)
            </button>
          </div>
        </div>

        {/* Clickable Date Strip (Locked Tomorrow + Editable Past 7/30 Days) */}
        {salesHistory && (
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
              {/* Locked Tomorrow Card */}
              <div
                title="Besok masih berupa prediksi AI sehingga tidak bisa diedit"
                className="shrink-0 w-36 p-3 rounded-2xl bg-espresso-950/60 border border-dashed border-stone-600 text-stone-400 cursor-not-allowed select-none"
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  <span>Besok</span>
                  <Lock className="w-3 h-3 text-stone-400" />
                </div>
                <p className="text-sm font-extrabold text-stone-300 mt-1">
                  {formatShortDate(salesHistory.tomorrow)}
                </p>
                <p className="text-[10px] text-stone-500 mt-1">Prediksi (Terkunci)</p>
              </div>

              {/* Editable Past Days (Today -> Backwards) */}
              {visibleHistory.map((day) => {
                const isSelected = day.date === selectedDate;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => handleSelectDate(day.date)}
                    className={`shrink-0 w-36 text-left p-3 rounded-2xl border transition-all ${
                      isSelected
                        ? 'bg-gradient-to-br from-gold-400 to-terracotta-400 text-espresso-950 border-gold-200 shadow-lg scale-[1.01]'
                        : 'bg-espresso-800/85 hover:bg-espresso-800 text-white border-stone-700 hover:border-gold-400/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
                      <span className={isSelected ? 'text-espresso-950' : 'text-gold-300'}>
                        {day.is_today ? 'Hari Ini' : day.day_name}
                      </span>
                      <span className={isSelected ? 'text-espresso-900' : 'text-stone-400'}>
                        {formatShortDate(day.date)}
                      </span>
                    </div>
                    <p
                      className={`text-base font-extrabold mt-1 ${
                        isSelected ? 'text-espresso-950' : 'text-white'
                      }`}
                    >
                      {day.total_portions} porsi
                    </p>
                    <p
                      className={`text-[10px] font-semibold mt-0.5 truncate ${
                        isSelected ? 'text-espresso-900' : 'text-stone-300'
                      }`}
                    >
                      {formatRupiah(day.total_revenue_rp)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Post-Submit Success Summary Card */}
      {lastResult && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
                  Penjualan Tanggal {formatShortDate(lastResult.sale_date)} ({lastResult.sale_date}) Berhasil Diperbarui
                </h3>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Total tercatat:{' '}
                  <strong>
                    {lastResult.previous_total_portions} → {lastResult.total_portions} porsi
                  </strong>{' '}
                  ({lastResult.delta_portions >= 0 ? '+' : ''}
                  {lastResult.delta_portions} porsi) · Omzet{' '}
                  <strong>{formatRupiah(lastResult.total_revenue_rp)}</strong> ·{' '}
                  {lastResult.stock_deducted
                    ? 'Stok gudang otomatis disesuaikan berdasarkan selisih perubahan.'
                    : 'Stok gudang tidak diubah.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onNavigateToTrends}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white text-xs font-bold"
              >
                <TrendingUp className="w-3.5 h-3.5 text-gold-400" />
                <span>Lihat di Tren &amp; Analisis</span>
              </button>
              <button
                type="button"
                onClick={onNavigateToProcurement}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Cek Daftar Belanja</span>
              </button>
            </div>
          </div>

          {lastResult.ingredient_deductions.some((d) => d.delta_used_qty !== 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {lastResult.ingredient_deductions
                .filter((d) => d.delta_used_qty !== 0)
                .map((d) => (
                  <div
                    key={d.ingredient_id}
                    className="bg-white rounded-xl p-3 border border-emerald-200 text-xs"
                  >
                    <p className="font-bold text-espresso-900 truncate">{d.ingredient_name}</p>
                    <p className="text-stone-500 mt-1 flex items-center gap-1">
                      <span>{d.stock_before}</span>
                      <ArrowRight className="w-3 h-3 text-stone-400" />
                      <span
                        className={
                          d.is_low_after
                            ? 'font-extrabold text-rose-700'
                            : 'font-extrabold text-emerald-700'
                        }
                      >
                        {d.stock_after} {d.unit}
                      </span>
                    </p>
                    <p
                      className={`text-[11px] font-semibold mt-0.5 ${
                        d.delta_used_qty > 0 ? 'text-terracotta-700' : 'text-blue-700'
                      }`}
                    >
                      {d.delta_used_qty > 0
                        ? `Terpotong -${d.delta_used_qty} ${d.unit}`
                        : `Dikembalikan +${Math.abs(d.delta_used_qty)} ${d.unit}`}
                    </p>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Selected Date Controls + Quick Presets Bar */}
      <div className="bg-white rounded-2xl border border-parchment-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 font-semibold text-espresso-900">
            <Calendar className="w-4 h-4 text-terracotta-600" />
            <span>Edit Tanggal:</span>
            <input
              type="date"
              value={selectedDate}
              min={salesHistory?.min_editable_date}
              max={salesHistory?.max_editable_date}
              onChange={(e) => handleSelectDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-parchment-300 bg-parchment-50 font-bold text-espresso-900"
            />
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer select-none font-semibold text-stone-700">
            <input
              type="checkbox"
              checked={promoActive}
              onChange={(e) => setPromoActive(e.target.checked)}
              className="rounded border-stone-300 text-terracotta-600 focus:ring-gold-400"
            />
            <span>Ada Promo</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer select-none font-semibold text-stone-700">
            <input
              type="checkbox"
              checked={isHoliday}
              onChange={(e) => setIsHoliday(e.target.checked)}
              className="rounded border-stone-300 text-terracotta-600 focus:ring-gold-400"
            />
            <span>Hari Libur</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer select-none px-2.5 py-1 rounded-lg bg-parchment-100 border border-parchment-200 font-bold text-espresso-900">
            <input
              type="checkbox"
              checked={deductStock}
              onChange={(e) => setDeductStock(e.target.checked)}
              className="rounded border-stone-300 text-espresso-900 focus:ring-gold-400"
            />
            <span>Sesuaikan stok gudang dari selisih</span>
          </label>
        </div>

        {/* Quick Simulation Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset(1.0)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gold-100 hover:bg-gold-200 text-espresso-950 font-bold"
          >
            <Sparkles className="w-3 h-3 text-terracotta-700" />
            <span>Sesuai Prediksi</span>
          </button>
          <button
            type="button"
            onClick={() => applyPreset(1.3)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold"
          >
            <Flame className="w-3 h-3" />
            <span>Ramai +30%</span>
          </button>
          <button
            type="button"
            onClick={() => applyPreset(0.7)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold"
          >
            <TrendingDown className="w-3 h-3" />
            <span>Sepi -30%</span>
          </button>
          <button
            type="button"
            onClick={restoreSavedForDate}
            disabled={!preview.hasChanges}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-40 text-stone-700 font-semibold"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Batal Edit</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Menu Portion Editor */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-extrabold text-espresso-900">
              Catatan Penjualan:{' '}
              <span className="text-terracotta-700">
                {activeRecord?.is_today ? 'Hari Ini · ' : `${activeRecord?.day_name ?? ''} · `}
                {selectedDate ? formatShortDate(selectedDate) : '-'}
              </span>
            </h3>
            <span className="text-[11px] text-stone-500">
              Angka di bawah otomatis dimuat dari database
            </span>
          </div>

          {menus.map((menu) => {
            const qty = portions[menu.id] ?? 0;
            const savedQty = activeRecord?.menu_sales?.[menu.id] ?? 0;
            const delta = qty - savedQty;
            const menuBoms = bomsByMenu[menu.id] ?? [];
            const subtotal = qty * menu.price;

            return (
              <div
                key={menu.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 transition-all shadow-sm ${
                  delta !== 0
                    ? 'border-gold-400 ring-1 ring-gold-300/70'
                    : 'border-parchment-200 hover:border-parchment-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-parchment-100 text-espresso-800 border border-parchment-200">
                        {menu.category}
                      </span>
                      <span className="text-xs font-bold text-terracotta-700">
                        {formatRupiah(menu.price)} / porsi
                      </span>
                      <span className="text-[11px] font-semibold text-stone-500">
                        · Tercatat: <strong>{savedQty}</strong> porsi
                      </span>
                      {delta !== 0 && (
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            delta > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta} porsi
                        </span>
                      )}
                    </div>

                    <h4 className="text-base font-extrabold text-espresso-900">{menu.name}</h4>

                    {/* Compact Recipe BOM badges */}
                    {menuBoms.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {menuBoms.map((b) => {
                          const ing = ingredientMap[b.ingredient_id];
                          if (!ing) return null;
                          return (
                            <span
                              key={b.id}
                              className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-stone-50 text-stone-600 border border-stone-200"
                            >
                              {ing.name}: <strong>{b.quantity_per_portion}</strong> {ing.unit}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Stepper + Numeric Input */}
                  <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stepMenuQty(menu.id, -5)}
                        className="px-2 py-2 rounded-lg bg-parchment-100 hover:bg-parchment-200 text-espresso-900 text-[11px] font-extrabold"
                      >
                        -5
                      </button>
                      <button
                        type="button"
                        onClick={() => stepMenuQty(menu.id, -1)}
                        className="w-8 h-8 rounded-lg bg-parchment-100 hover:bg-parchment-200 text-espresso-900 flex items-center justify-center"
                        aria-label={`Kurangi ${menu.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={qty}
                        onChange={(e) => setMenuQty(menu.id, parseInt(e.target.value || '0', 10))}
                        className="w-20 text-center py-1.5 px-2 rounded-xl border-2 border-parchment-300 focus:border-gold-400 focus:outline-none text-base font-extrabold text-espresso-900 bg-parchment-50"
                      />

                      <button
                        type="button"
                        onClick={() => stepMenuQty(menu.id, 1)}
                        className="w-8 h-8 rounded-lg bg-espresso-900 hover:bg-espresso-800 text-white flex items-center justify-center"
                        aria-label={`Tambah ${menu.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepMenuQty(menu.id, 5)}
                        className="px-2 py-2 rounded-lg bg-espresso-900 hover:bg-espresso-800 text-gold-300 text-[11px] font-extrabold"
                      >
                        +5
                      </button>
                    </div>

                    <div className="text-[11px] font-bold text-stone-600">
                      Omzet Menu:{' '}
                      <span className={qty > 0 ? 'text-espresso-900' : 'text-stone-400'}>
                        {formatRupiah(subtotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Sticky Live Reverse-BOM Impact & Save */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <div className="bg-white rounded-3xl border border-parchment-200 shadow-md overflow-hidden">
            <div className="p-5 bg-gradient-to-br from-espresso-900 to-espresso-800 text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-gold-300 flex items-center gap-1.5">
                  <PackageMinus className="w-4 h-4" />
                  Ringkasan &amp; Dampak ke Stok
                </span>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-gold-400/20 text-gold-300 border border-gold-400/30">
                  {preview.prevTotalPortions} → {preview.totalPortions} porsi
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4">
                <div className="bg-espresso-950/60 rounded-xl p-2.5 border border-stone-700/60">
                  <p className="text-[10px] text-stone-400">Omzet Hari Ini</p>
                  <p className="text-xs sm:text-sm font-extrabold text-gold-300 mt-0.5 truncate">
                    {formatRupiah(preview.totalRevenue)}
                  </p>
                </div>
                <div className="bg-espresso-950/60 rounded-xl p-2.5 border border-stone-700/60">
                  <p className="text-[10px] text-stone-400">Modal Bahan</p>
                  <p className="text-xs sm:text-sm font-extrabold text-terracotta-300 mt-0.5 truncate">
                    {formatRupiah(preview.totalCogs)}
                  </p>
                </div>
                <div className="bg-espresso-950/60 rounded-xl p-2.5 border border-stone-700/60">
                  <p className="text-[10px] text-stone-400">Laba Kotor</p>
                  <p className="text-xs sm:text-sm font-extrabold text-emerald-300 mt-0.5 truncate">
                    {formatRupiah(preview.grossProfit)}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {preview.shortfallCount > 0 && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>{preview.shortfallCount} bahan baku</strong> stoknya kurang untuk
                    tambahan penjualan ini. Sisa stok akan menjadi <strong>0</strong> dan masuk
                    prioritas beli.
                  </span>
                </div>
              )}

              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {preview.deductions.map((d) => {
                  const isShort = d.shortfall_qty > 0;
                  const hasDelta = d.delta_used_qty !== 0;

                  return (
                    <div
                      key={d.ingredient_id}
                      className={`p-3 rounded-xl border text-xs ${
                        isShort
                          ? 'bg-rose-50/70 border-rose-200'
                          : hasDelta
                          ? 'bg-gold-50/70 border-gold-300'
                          : 'bg-parchment-50 border-parchment-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-espresso-900 truncate">
                          {d.ingredient_name}
                        </span>
                        <span className="text-[11px] font-semibold text-stone-600 shrink-0">
                          Total pakai: <strong>{d.used_qty}</strong> {d.unit}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-stone-600 mt-1">
                        <span>
                          Stok Gudang: <strong>{d.stock_before}</strong>
                          {deductStock && hasDelta && (
                            <>
                              {' '}
                              →{' '}
                              <strong
                                className={
                                  isShort
                                    ? 'text-rose-700'
                                    : d.is_low_after
                                    ? 'text-amber-800'
                                    : 'text-emerald-700'
                                }
                              >
                                {d.stock_after} {d.unit}
                              </strong>
                            </>
                          )}
                        </span>

                        {hasDelta ? (
                          <span
                            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                              d.delta_used_qty > 0
                                ? 'bg-terracotta-100 text-terracotta-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {d.delta_used_qty > 0
                              ? `Potong -${d.delta_used_qty} ${d.unit}`
                              : `Kembali +${Math.abs(d.delta_used_qty)} ${d.unit}`}
                          </span>
                        ) : (
                          <span className="text-[10px] text-stone-400">Tidak berubah</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !preview.hasChanges}
                className="w-full py-3 px-4 rounded-xl bg-espresso-900 hover:bg-espresso-800 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition-all"
              >
                <Save className="w-4 h-4 text-gold-400" />
                <span>
                  {isSubmitting
                    ? 'Menyimpan Perubahan...'
                    : preview.hasChanges
                    ? `Simpan Perubahan (${selectedDate ? formatShortDate(selectedDate) : ''})`
                    : 'Ubah Angka Menu untuk Menyimpan'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
