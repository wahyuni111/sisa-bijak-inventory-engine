import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { SisaBijakApiClient } from './api/sisaBijakApi';
import {
  DashboardResponse,
  HealthResponse,
  MLEvaluationResponse,
  OpnameAuditDTO,
  SandboxProfileDTO,
  SimulationDTO,
} from './types/api';
import { ActiveTab, Header } from './components/layout/Header';
import { KPICards } from './components/dashboard/KPICards';
import { SimulationControls } from './components/dashboard/SimulationControls';
import { ForecastChart } from './components/dashboard/ForecastChart';
import { OverstockSalvagePanel } from './components/dashboard/OverstockSalvagePanel';
import { ProcurementTable } from './components/dashboard/ProcurementTable';
import { FastStockOpname } from './components/kitchen/FastStockOpname';
import { ModelLabView } from './components/ml/ModelLabView';
import { SandboxAndDatabaseView } from './components/sandbox/SandboxAndDatabaseView';
import { BOMConfigModal } from './components/modal/BOMConfigModal';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [mlMetrics, setMlMetrics] = useState<MLEvaluationResponse | null>(null);
  const [profiles, setProfiles] = useState<SandboxProfileDTO[]>([]);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'BELI' | 'STOP_RESTOCK'>('ALL');
  const [isBOMModalOpen, setIsBOMModalOpen] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setErrorMsg(null);
      const [h, dash, metrics, profs] = await Promise.all([
        SisaBijakApiClient.getHealth(),
        SisaBijakApiClient.getDashboard(),
        SisaBijakApiClient.getMLMetrics(),
        SisaBijakApiClient.getSandboxProfiles(),
      ]);
      setHealth(h);
      setDashboard(dash);
      setMlMetrics(metrics);
      setProfiles(profs.profiles);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message}. Pastikan server FastAPI backend sedang berjalan di port 8000.`
          : 'Gagal terhubung ke server Backend API.'
      );
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSimulate = async (next: SimulationDTO) => {
    setIsSimulating(true);
    try {
      const updated = await SisaBijakApiClient.simulateForecast(next);
      setDashboard(updated);
    } finally {
      setIsSimulating(false);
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

  const handleUpdateBOM = async (bomId: number, newQty: number) => {
    const updated = await SisaBijakApiClient.updateBOM(bomId, newQty);
    setDashboard(updated);
  };

  const handleSwitchProfile = async (profileId: string, days: number) => {
    const res = await SisaBijakApiClient.switchSandboxProfile(profileId, days);
    setDashboard(res.dashboard);
    setMlMetrics(res.metrics);
    const h = await SisaBijakApiClient.getHealth();
    setHealth(h);
  };

  const handleUploadCSV = async (file: File): Promise<number> => {
    const res = await SisaBijakApiClient.uploadSalesCSV(file);
    setMlMetrics(res.metrics);
    const dash = await SisaBijakApiClient.getDashboard();
    setDashboard(dash);
    return res.rows_ingested;
  };

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-parchment-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-3xl p-8 border border-rose-300 shadow-xl space-y-4">
          <div className="flex items-center gap-3 text-rose-700">
            <AlertCircle className="w-7 h-7 shrink-0" />
            <h2 className="text-lg font-extrabold">Backend API Belum Terhubung</h2>
          </div>
          <p className="text-xs text-stone-700 leading-relaxed">{errorMsg}</p>
          <pre className="p-3 rounded-xl bg-espresso-900 text-gold-300 text-xs font-mono overflow-x-auto">
            uvicorn backend.api.main:app --reload --port 8000
          </pre>
          <button
            onClick={loadAll}
            className="w-full py-2.5 rounded-xl bg-espresso-900 text-white text-xs font-bold flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4 text-gold-400" />
            <span>Coba Hubungkan Ulang</span>
          </button>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="min-h-screen bg-parchment-50 flex items-center justify-center text-sm font-semibold text-espresso-900">
        Memuat SISA-BIJAK Engine...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-parchment-50 flex flex-col">
      <Header
        store={dashboard.store}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenBOMModal={() => setIsBOMModalOpen(true)}
        databaseBackend={health?.database_backend || 'sqlite'}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <KPICards
              kpis={dashboard.kpis}
              onFilterStopRestock={() => setActiveFilter('STOP_RESTOCK')}
              onFilterNeedRestock={() => setActiveFilter('BELI')}
            />
            <SimulationControls
              simulation={dashboard.simulation}
              isLoading={isSimulating}
              onSimulate={handleSimulate}
            />
            <ForecastChart
              trendData={dashboard.trend_7d}
              menuForecasts={dashboard.menu_forecasts}
              simulation={dashboard.simulation}
            />
            <OverstockSalvagePanel plans={dashboard.procurement_plans} />
            <ProcurementTable
              plans={dashboard.procurement_plans}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              storeName={dashboard.store.name}
            />
          </div>
        )}

        {activeTab === 'audit' && (
          <FastStockOpname
            opnameSuggestions={dashboard.opname_suggestions}
            recentAudits={dashboard.recent_audits}
            onSubmitOpname={handleSubmitOpname}
          />
        )}

        {activeTab === 'ml_lab' && <ModelLabView metrics={mlMetrics} />}

        {activeTab === 'sandbox' && (
          <SandboxAndDatabaseView
            health={health}
            profiles={profiles}
            activeProfileId={dashboard.store.profile_id}
            onSwitchProfile={handleSwitchProfile}
            onUploadCSV={handleUploadCSV}
          />
        )}
      </main>

      <footer className="border-t border-parchment-200 bg-white py-5 text-xs text-stone-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-bold text-espresso-900">
            SISA-BIJAK — Clean Architecture (ml_engine · FastAPI · React)
          </span>
          <span>2 Pilar ML: XGBoost Demand Regression + Random Forest Risk Classification</span>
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
    </div>
  );
};
