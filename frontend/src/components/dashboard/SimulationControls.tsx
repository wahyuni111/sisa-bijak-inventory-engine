import React from 'react';
import { Calendar, CloudRain, Percent, Sliders, Sun, Thermometer } from 'lucide-react';
import { SimulationDTO } from '../../types/api';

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
  return (
    <div className="bg-gradient-to-r from-espresso-900 via-espresso-850 to-terracotta-900/90 text-white rounded-2xl p-5 border border-gold-400/30 shadow-lg">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-400/20 border border-gold-400/40 flex items-center justify-center text-gold-300 shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-sm text-white">
                Simulator Konteks Eksternal (Live ML Inference)
              </h4>
              {isLoading && (
                <span className="text-[10px] font-bold bg-gold-400 text-espresso-950 px-2 py-0.5 rounded-full animate-pulse">
                  Menghitung...
                </span>
              )}
            </div>
            <p className="text-xs text-stone-300">
              Parameter ini langsung dikirim ke model XGBoost Regressor & Random Forest di Backend API
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Date Picker */}
          <label className="flex items-center gap-2 bg-espresso-800/90 px-3 py-1.5 rounded-xl border border-stone-700 text-xs">
            <Calendar className="w-3.5 h-3.5 text-gold-400" />
            <input
              type="date"
              value={simulation.target_date}
              onChange={(e) => onSimulate({ ...simulation, target_date: e.target.value })}
              className="bg-transparent text-white font-semibold focus:outline-none"
            />
          </label>

          {/* Rainfall Slider */}
          <div className="flex items-center gap-2 bg-espresso-800/90 px-3 py-1.5 rounded-xl border border-stone-700">
            {simulation.rainfall_mm > 15 ? (
              <CloudRain className="w-4 h-4 text-blue-400 shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-gold-400 shrink-0" />
            )}
            <div className="flex flex-col">
              <span className="text-[10px] text-stone-300 uppercase font-semibold">
                Hujan: {simulation.rainfall_mm} mm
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
                className="w-24 h-1.5 bg-stone-700 rounded-lg appearance-none cursor-pointer accent-gold-400"
              />
            </div>
          </div>

          {/* Temperature Slider */}
          <div className="flex items-center gap-2 bg-espresso-800/90 px-3 py-1.5 rounded-xl border border-stone-700">
            <Thermometer className="w-4 h-4 text-terracotta-400 shrink-0" />
            <div className="flex flex-col">
              <span className="text-[10px] text-stone-300 uppercase font-semibold">
                Suhu: {simulation.temperature_c}°C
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
                className="w-20 h-1.5 bg-stone-700 rounded-lg appearance-none cursor-pointer accent-terracotta-400"
              />
            </div>
          </div>

          {/* Holiday Toggle */}
          <button
            onClick={() => onSimulate({ ...simulation, is_holiday: !simulation.is_holiday })}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
              simulation.is_holiday
                ? 'bg-gold-400 text-espresso-950 border-gold-300 shadow-gold-glow'
                : 'bg-espresso-800 text-stone-300 border-stone-700 hover:text-white'
            }`}
          >
            {simulation.is_holiday ? 'Hari Libur: Ya' : 'Hari Normal'}
          </button>

          {/* Promo Toggle */}
          <button
            onClick={() => onSimulate({ ...simulation, promo_active: !simulation.promo_active })}
            className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
              simulation.promo_active
                ? 'bg-terracotta-500 text-white border-terracotta-400 shadow-terracotta-glow'
                : 'bg-espresso-800 text-stone-300 border-stone-700 hover:text-white'
            }`}
          >
            <Percent className="w-3.5 h-3.5" />
            <span>{simulation.promo_active ? 'Promo Aktif' : 'Tanpa Promo'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
