import React from 'react';
import { Calendar, CloudRain, Percent, Sliders, Sun, Thermometer } from 'lucide-react';
import { HorizonDays, SimulationDTO } from '../../types/api';

interface SimulationControlsProps {
  simulation: SimulationDTO;
  isLoading: boolean;
  onSimulate: (next: SimulationDTO) => void;
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  simulation,
  isLoading,
  onSimulate,
}) => {
  const horizons: { days: HorizonDays; label: string }[] = [
    { days: 3, label: '3 Hari' },
    { days: 7, label: '1 Minggu' },
    { days: 30, label: '1 Bulan' },
  ];

  return (
    <div className="bg-gradient-to-r from-espresso-900 via-espresso-850 to-terracotta-900/90 text-white rounded-2xl p-5 border border-gold-400/30 shadow-lg space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-400/20 border border-gold-400/40 flex items-center justify-center text-gold-300 shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-sm text-white">
                Atur Skala Waktu &amp; Kondisi Perkiraan Toko
              </h4>
              {isLoading && (
                <span className="text-[10px] font-bold bg-gold-400 text-espresso-950 px-2 py-0.5 rounded-full animate-pulse">
                  Memperbarui...
                </span>
              )}
            </div>
            <p className="text-xs text-stone-300">
              Pilih rentang hari belanja serta kondisi cuaca atau hari libur untuk menyesuaikan hitungan kebutuhan bahan.
            </p>
          </div>
        </div>

        {/* Time Horizon Scale Switcher */}
        <div className="flex items-center gap-1.5 bg-espresso-950/70 p-1 rounded-xl border border-stone-700 self-start lg:self-auto">
          <span className="text-[11px] text-stone-400 font-semibold px-2">Skala:</span>
          {horizons.map((h) => (
            <button
              key={h.days}
              type="button"
              onClick={() => onSimulate({ ...simulation, horizon_days: h.days })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                simulation.horizon_days === h.days
                  ? 'bg-gold-400 text-espresso-950 shadow-sm'
                  : 'text-stone-300 hover:text-white hover:bg-espresso-800'
              }`}
            >
              {h.label}
            </button>
          ))}
        </div>
      </div>

      {/* Weather / Calendar Conditions */}
      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
        <label className="flex items-center gap-2 bg-espresso-800/90 px-3 py-1.5 rounded-xl border border-stone-700 text-xs">
          <Calendar className="w-3.5 h-3.5 text-gold-400" />
          <input
            type="date"
            value={simulation.target_date}
            onChange={(e) => onSimulate({ ...simulation, target_date: e.target.value })}
            className="bg-transparent text-white font-semibold focus:outline-none"
          />
        </label>

        <div className="flex items-center gap-2.5 bg-espresso-800/90 px-3 py-2 rounded-xl border border-stone-700">
          {simulation.rainfall_mm > 15 ? (
            <CloudRain className="w-4 h-4 text-blue-400 shrink-0" />
          ) : (
            <Sun className="w-4 h-4 text-gold-400 shrink-0" />
          )}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] leading-none text-stone-300 font-semibold">
              Perkiraan Hujan: {simulation.rainfall_mm > 25 ? 'Deras' : simulation.rainfall_mm > 5 ? 'Gerimis' : 'Cerah'} ({simulation.rainfall_mm} mm)
            </span>
            <input
              type="range"
              min="0"
              max="55"
              step="5"
              value={simulation.rainfall_mm}
              onChange={(e) =>
                onSimulate({ ...simulation, rainfall_mm: Number(e.target.value) })
              }
              className="w-32 h-2 bg-stone-700 rounded-lg cursor-pointer accent-gold-400"
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-espresso-800/90 px-3 py-2 rounded-xl border border-stone-700">
          <Thermometer className="w-4 h-4 text-terracotta-400 shrink-0" />
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] leading-none text-stone-300 font-semibold">
              Suhu Udara: {simulation.temperature_c}°C
            </span>
            <input
              type="range"
              min="20"
              max="36"
              step="0.5"
              value={simulation.temperature_c}
              onChange={(e) =>
                onSimulate({ ...simulation, temperature_c: Number(e.target.value) })
              }
              className="w-28 h-2 bg-stone-700 rounded-lg cursor-pointer accent-terracotta-400"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSimulate({ ...simulation, is_holiday: !simulation.is_holiday })}
          className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
            simulation.is_holiday
              ? 'bg-gold-400 text-espresso-950 border-gold-300 shadow-gold-glow'
              : 'bg-espresso-800 text-stone-300 border-stone-700 hover:text-white'
          }`}
        >
          {simulation.is_holiday ? 'Tanggal Merah / Libur' : 'Hari Biasa'}
        </button>

        <button
          type="button"
          onClick={() => onSimulate({ ...simulation, promo_active: !simulation.promo_active })}
          className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
            simulation.promo_active
              ? 'bg-terracotta-500 text-white border-terracotta-400 shadow-terracotta-glow'
              : 'bg-espresso-800 text-stone-300 border-stone-700 hover:text-white'
          }`}
        >
          <Percent className="w-3.5 h-3.5" />
          <span>{simulation.promo_active ? 'Sedang Ada Promo' : 'Tanpa Promo'}</span>
        </button>
      </div>
    </div>
  );
};
