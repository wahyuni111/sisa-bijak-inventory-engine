import React, { useState } from 'react';
import {
  Calculator,
  ChevronDown,
  ClipboardEdit,
  HelpCircle,
  Home,
  LayoutDashboard,
  ShoppingBag,
  Store as StoreIcon,
  TrendingUp,
} from 'lucide-react';
import { OrganicLogo } from './OrganicLogo';
import { StoreDTO, StoreProfileDTO } from '../../types/api';

export type ActiveTab = 'overview' | 'trends' | 'procurement' | 'sales_sim' | 'inventory';

interface HeaderProps {
  store: StoreDTO;
  profiles: StoreProfileDTO[];
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onSwitchStore: (profileId: string) => Promise<void>;
  onOpenGuide: () => void;
  onBackToLanding: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  store,
  profiles,
  activeTab,
  onSelectTab,
  onSwitchStore,
  onOpenGuide,
  onBackToLanding,
}) => {
  const [storeOpen, setStoreOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Ringkasan', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'trends', label: 'Tren & Analisis', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'procurement', label: 'Daftar Belanja', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'sales_sim', label: 'Simulasi Penjualan', icon: <Calculator className="w-4 h-4" /> },
    { id: 'inventory', label: 'Input Stok & Bahan', icon: <ClipboardEdit className="w-4 h-4" /> },
  ];

  const handleSelectProfile = async (profileId: string) => {
    setStoreOpen(false);
    if (profileId === store.profile_id) return;
    setSwitching(true);
    try {
      await onSwitchStore(profileId);
    } finally {
      setSwitching(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-espresso-900 text-parchment-50 border-b border-gold-400/20 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Left: Brand + Store Switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToLanding}
              title="Kembali ke Halaman Pengenalan SISA-BIJAK"
              className="flex items-center gap-3 text-left group shrink-0"
            >
              <OrganicLogo className="w-10 h-10" />
              <div className="shrink-0">
                <span className="font-extrabold text-lg tracking-wide text-white group-hover:text-gold-300 transition-colors block leading-tight">
                  SISA<span className="text-gold-400">-BIJAK</span>
                </span>
                <span className="text-[11px] text-stone-400 hidden sm:block">
                  Pantau Stok &amp; Cegah Bahan Terbuang
                </span>
              </div>
            </button>

            {/* Store / Outlet Switcher */}
            <div className="relative hidden md:block ml-2">
              <button
                type="button"
                onClick={() => setStoreOpen(!storeOpen)}
                disabled={switching}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-espresso-800 hover:bg-stone-800 border border-gold-400/25 text-left transition-colors"
              >
                <StoreIcon className="w-4 h-4 text-gold-400 shrink-0" />
                <span className="text-xs font-semibold text-parchment-50 max-w-[190px] truncate">
                  {switching ? 'Mengganti usaha...' : store.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              </button>

              {storeOpen && profiles.length > 0 && (
                <div className="absolute left-0 mt-2 w-72 bg-espresso-900 border border-stone-700 rounded-2xl shadow-2xl py-1.5 z-50">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400 border-b border-stone-800">
                    Pilih Jenis / Cabang Usaha
                  </div>
                  {profiles.map((p) => (
                    <button
                      key={p.profile_id}
                      type="button"
                      onClick={() => handleSelectProfile(p.profile_id)}
                      className={`w-full text-left px-3.5 py-2.5 text-xs hover:bg-espresso-800 transition-colors ${
                        p.profile_id === store.profile_id
                          ? 'bg-gold-400/15 text-gold-300 font-bold'
                          : 'text-stone-200'
                      }`}
                    >
                      <p className="truncate">{p.store_name}</p>
                      <p className="text-[10px] text-stone-400 truncate mt-0.5">{p.location}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Clean Single-Row Navigation + Guide Button */}
          <div className="flex items-center gap-2 overflow-x-auto">
            <nav className="flex items-center gap-1 bg-espresso-950/70 p-1 rounded-xl border border-stone-800">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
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
              type="button"
              onClick={onBackToLanding}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-espresso-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold border border-stone-700 whitespace-nowrap transition-colors"
              title="Lihat Halaman Informasi Sistem"
            >
              <Home className="w-3.5 h-3.5 text-gold-400" />
              <span className="hidden sm:inline">Beranda</span>
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-espresso-800 hover:bg-stone-700 text-gold-300 text-xs font-semibold border border-gold-400/30 whitespace-nowrap transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Panduan</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
