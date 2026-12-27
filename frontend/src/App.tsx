import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { SisaBijakApiClient } from './api/sisaBijakApi';
import {
  DashboardResponse,
  EditableSalesHistoryResponse,
  HorizonDays,
  IngredientPayload,
  OpnameAuditDTO,
  SalesSimulationPayload,
  SalesSimulationSummaryDTO,
  SimulationDTO,
  StoreProfileDTO,
} from './types/api';
import { ActiveTab, Header } from './components/layout/Header';
import { LandingPage } from './components/landing/LandingPage';
import { KPICards } from './components/dashboard/KPICards';
import { SimulationControls } from './components/dashboard/SimulationControls';
import { ForecastChart } from './components/dashboard/ForecastChart';
import { OverstockSalvagePanel } from './components/dashboard/OverstockSalvagePanel';
import { ProcurementTable } from './components/dashboard/ProcurementTable';
import { TrendsDashboardView } from './components/trends/TrendsDashboardView';
import { FastStockOpname } from './components/kitchen/FastStockOpname';
import { SalesSimulationView } from './components/sales/SalesSimulationView';
import { BOMConfigModal } from './components/modal/BOMConfigModal';
import { GuideModal } from './components/modal/GuideModal';

export const App: React.FC = () => {
  const [view, setView] = useState<'landing' | 'app'>('landing');
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [salesHistory, setSalesHistory] = useState<EditableSalesHistoryResponse | null>(null);
  const [profiles, setProfiles] = useState<StoreProfileDTO[]>([]);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'BELI' | 'STOP_RESTOCK'>('ALL');
  const [isBOMModalOpen, setIsBOMModalOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setErrorMsg(null);
      const [dash, profs, hist] = await Promise.all([
        SisaBijakApiClient.getDashboard(7),
        SisaBijakApiClient.getStoreProfiles(),
        SisaBijakApiClient.getSalesHistory(30),
      ]);
      setDashboard(dash);
      setProfiles(profs.profiles);
      setSalesHistory(hist);
    } catch (err) {
      const hasRemoteApi = Boolean(import.meta.env.VITE_API_BASE_URL);
      const hint = hasRemoteApi
        ? 'Server backend mungkin sedang bangun dari mode sleep (paket gratis Render butuh ±30–50 detik). Tunggu sebentar lalu klik Coba Hubungkan Ulang.'
        : 'Pastikan server backend sudah dijalankan di port 8000.';
      setErrorMsg(err instanceof Error ? `${err.message}. ${hint}` : `Gagal terhubung ke server aplikasi. ${hint}`);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleEnterApp = (initialTab: ActiveTab = 'overview') => {
    setActiveTab(initialTab);
    setView('app');
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!dashboard && errorMsg) {
      loadAll();
    }
  };

  const handleBackToLanding = () => {
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSimulate = async (next: SimulationDTO) => {
    setIsLoading(true);
    try {
      const updated = await SisaBijakApiClient.simulateForecast(next);
      setDashboard(updated);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangeHorizon = async (days: HorizonDays) => {
    if (!dashboard) return;
    await handleSimulate({ ...dashboard.simulation, horizon_days: days });
  };

  const handleSwitchStore = async (profileId: string) => {
    setIsLoading(true);
    try {
      const res = await SisaBijakApiClient.switchStoreProfile(profileId, 365);
      setDashboard(res.dashboard);
      const hist = await SisaBijakApiClient.getSalesHistory(30);
      setSalesHistory(hist);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitOpname = async (
    stocks: Record<string, number>,
    recordedBy: string,
    entryModes: Record<string, string>
  ): Promise<OpnameAuditDTO[]> => {
    const res = await SisaBijakApiClient.submitStockOpname(stocks, recordedBy, entryModes);
    setDashboard(res.dashboard);
    return res.submitted_audits;
  };

  const handleAddIngredient = async (payload: IngredientPayload) => {
    const updated = await SisaBijakApiClient.addIngredient(payload);
    setDashboard(updated);
  };

  const handleUpdateIngredient = async (id: string, payload: IngredientPayload) => {
    const updated = await SisaBijakApiClient.updateIngredient(id, payload);
    setDashboard(updated);
  };

  const handleUpdateBOM = async (bomId: number, newQty: number) => {
    const updated = await SisaBijakApiClient.updateBOM(bomId, newQty);
    setDashboard(updated);
  };

  const handleSubmitSalesSimulation = async (
    payload: SalesSimulationPayload
  ): Promise<SalesSimulationSummaryDTO> => {
    const res = await SisaBijakApiClient.submitSalesSimulation(payload);
    setDashboard(res.dashboard);
    setSalesHistory(res.history);
    return res.summary;
  };

  if (view === 'landing') {
    return <LandingPage onEnterApp={handleEnterApp} />;
  }

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-parchment-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-3xl p-8 border border-rose-300 shadow-xl space-y-4">
          <div className="flex items-center gap-3 text-rose-700">
            <AlertCircle className="w-7 h-7 shrink-0" />
            <h2 className="text-lg font-extrabold">Server Belum Terhubung</h2>
          </div>
          <p className="text-xs text-stone-700 leading-relaxed">{errorMsg}</p>
          {!import.meta.env.VITE_API_BASE_URL && (
            <pre className="p-3 rounded-xl bg-espresso-900 text-gold-300 text-xs font-mono overflow-x-auto">
              uvicorn backend.api.main:app --reload --port 8000
            </pre>
          )}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleBackToLanding}
              className="flex-1 py-2.5 rounded-xl bg-parchment-100 hover:bg-parchment-200 text-espresso-900 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
            <button
              type="button"
              onClick={loadAll}
              className="flex-1 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-gold-400" />
              <span>Coba Hubungkan Ulang</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="min-h-screen bg-parchment-50 flex flex-col items-center justify-center gap-3 text-sm font-semibold text-espresso-900">
        <span>Memuat SISA-BIJAK...</span>
        <button
          type="button"
          onClick={handleBackToLanding}
          className="text-xs font-bold text-terracotta-700 hover:underline"
        >
          Kembali ke Halaman Pengenalan
        </button>
      </div>
    );
  }

  const currentHorizon = (dashboard.simulation.horizon_days || 7) as HorizonDays;

  return (
    <div className="min-h-screen bg-parchment-50 flex flex-col">
      <Header
        store={dashboard.store}
        profiles={profiles}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSwitchStore={handleSwitchStore}
        onOpenGuide={() => setIsGuideOpen(true)}
        onBackToLanding={handleBackToLanding}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <KPICards
              kpis={dashboard.kpis}
              onFilterStopRestock={() => {
                setActiveFilter('STOP_RESTOCK');
                setActiveTab('procurement');
              }}
              onFilterNeedRestock={() => {
                setActiveFilter('BELI');
                setActiveTab('procurement');
              }}
            />
            <SimulationControls
              simulation={dashboard.simulation}
              isLoading={isLoading}
              onSimulate={handleSimulate}
            />
            <ForecastChart
              trendData={dashboard.trend_7d}
              menuForecasts={dashboard.menu_forecasts}
              simulation={dashboard.simulation}
            />
            <OverstockSalvagePanel plans={dashboard.procurement_plans} />
          </div>
        )}

        {activeTab === 'trends' && (
          <TrendsDashboardView
            trends={dashboard.trends}
            horizonDays={currentHorizon}
            isLoading={isLoading}
            onChangeHorizon={handleChangeHorizon}
          />
        )}

        {activeTab === 'procurement' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-parchment-200 shadow-sm">
              <div>
                <h2 className="text-lg font-extrabold text-espresso-900">
                  Perencanaan Belanja &amp; Takaran Resep
                </h2>
                <p className="text-xs text-stone-500">
                  Lihat saran belanja sesuai rentang hari dan sesuaikan takaran bahan untuk setiap menu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBOMModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white text-xs font-bold self-start"
              >
                <SlidersHorizontal className="w-4 h-4 text-gold-400" />
                <span>Atur Takaran Resep per Menu</span>
              </button>
            </div>

            <SimulationControls
              simulation={dashboard.simulation}
              isLoading={isLoading}
              onSimulate={handleSimulate}
            />

            <OverstockSalvagePanel plans={dashboard.procurement_plans} />

            <ProcurementTable
              plans={dashboard.procurement_plans}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              storeName={dashboard.store.name}
              horizonDays={currentHorizon}
            />
          </div>
        )}

        {activeTab === 'sales_sim' && (
          <SalesSimulationView
            menus={dashboard.menus}
            ingredients={dashboard.ingredients}
            boms={dashboard.boms}
            menuForecasts={dashboard.menu_forecasts}
            simulation={dashboard.simulation}
            salesHistory={salesHistory}
            onSubmitSales={handleSubmitSalesSimulation}
            onNavigateToProcurement={() => setActiveTab('procurement')}
            onNavigateToTrends={() => setActiveTab('trends')}
          />
        )}

        {activeTab === 'inventory' && (
          <FastStockOpname
            ingredients={dashboard.ingredients}
            opnameSuggestions={dashboard.opname_suggestions}
            recentAudits={dashboard.recent_audits}
            onSubmitOpname={handleSubmitOpname}
            onAddIngredient={handleAddIngredient}
            onUpdateIngredient={handleUpdateIngredient}
          />
        )}
      </main>

      <footer className="border-t border-parchment-200 bg-white py-5 text-xs text-stone-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-bold text-espresso-900">
            SISA-BIJAK — Asisten Stok &amp; Kontrol Sisa Bahan Usaha Kuliner
          </span>
          <span>{dashboard.store.name}</span>
        </div>
      </footer>

      <BOMConfigModal
        isOpen={isBOMModalOpen}
        onClose={() => setIsBOMModalOpen(false)}
        menus={dashboard.menus}
        ingredients={dashboard.ingredients}
        boms={dashboard.boms}
        onUpdateBOM={handleUpdateBOM}
      />

      <GuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
};
