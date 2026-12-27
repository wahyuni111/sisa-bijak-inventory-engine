import React from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Database,
  FlaskConical,
  MapPin,
  SlidersHorizontal,
  Store as StoreIcon,
} from 'lucide-react';
import { OrganicLogo } from './OrganicLogo';
import { StoreDTO } from '../../types/api';

export type ActiveTab = 'dashboard' | 'audit' | 'ml_lab' | 'sandbox';

interface HeaderProps {
  store: StoreDTO;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenBOMModal: () => void;
  databaseBackend: string;
}

export const Header: React.FC<HeaderProps> = ({
  store,
  activeTab,
  onSelectTab,
  onOpenBOMModal,
  databaseBackend,
}) => {
  const isMySQL = databaseBackend.toLowerCase().includes('mysql');

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Command Center', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'audit', label: 'Audit Opname', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'ml_lab', label: 'Model Lab & Metrik', icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'sandbox', label: 'Sandbox & XAMPP DB', icon: <Database className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-espresso-900 text-parchment-50 border-b border-gold-400/20 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 py-3">
          {/* Brand + Active Sandbox Profile */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <OrganicLogo className="w-10 h-10" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xl tracking-wide text-white">
                    SISA<span className="text-gold-400">-BIJAK</span>
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-terracotta-500/20 text-terracotta-200 border border-terracotta-400/40 px-2 py-0.5 rounded-full">
                    ML v2.0
                  </span>
                </div>
                <p className="text-[11px] text-stone-400 hidden sm:block">
                  Data Science Inventory & Food Waste Audit Platform
                </p>
              </div>
            </div>

            {/* Store / Profile Chip */}
            <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-espresso-800 border border-gold-400/20">
              <div className="w-7 h-7 rounded-lg bg-gold-400/15 flex items-center justify-center text-gold-400">
                <StoreIcon className="w-4 h-4" />
              </div>
              <div className="max-w-[260px]">
                <p className="text-xs font-semibold text-parchment-50 truncate">{store.name}</p>
                <p className="text-[10px] text-stone-400 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-terracotta-400 shrink-0" />
                  <span className="truncate">{store.location}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Tabs & Right Controls */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2">
            <nav className="flex items-center gap-1 bg-espresso-950/70 p-1 rounded-xl border border-stone-800">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectTab(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-gold-400 to-terracotta-400 text-espresso-950 shadow-sm'
                        : 'text-stone-300 hover:text-white hover:bg-espresso-800'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              onClick={onOpenBOMModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-espresso-800 hover:bg-stone-700 text-stone-200 hover:text-gold-300 text-xs font-semibold border border-stone-700 transition-colors"
              title="Ubah gramasi bahan per menu"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-gold-400" />
              <span className="hidden sm:inline">Resep BOM</span>
            </button>

            <button
              onClick={() => onSelectTab('sandbox')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                isMySQL
                  ? 'bg-gold-400/20 text-gold-300 border-gold-400/50'
                  : 'bg-espresso-800 text-stone-300 border-stone-700 hover:border-terracotta-400/50'
              }`}
              title="Status koneksi database aktif"
            >
              <Database className="w-3.5 h-3.5 text-gold-400" />
              <span className="hidden xl:inline">{databaseBackend}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
