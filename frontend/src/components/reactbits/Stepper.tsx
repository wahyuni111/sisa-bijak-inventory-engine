import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

export interface StepItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  outcomeLabel: string;
  outcomeValue: string;
  icon: React.ReactNode;
}

interface StepperProps {
  steps: StepItem[];
  onFinish?: () => void;
  finishLabel?: string;
}

/**
 * React Bits-inspired Interactive Stepper.
 * Calm, neutral palette with crisp transform/opacity transitions and zero glow lag.
 */
export const Stepper: React.FC<StepperProps> = ({
  steps,
  onFinish,
  finishLabel = 'Coba Langsung di Aplikasi',
}) => {
  const [current, setCurrent] = useState(0);
  const activeStep = steps[current];
  const isLast = current === steps.length - 1;

  return (
    <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden">
      {/* Top Step Indicators */}
      <div className="px-5 sm:px-8 pt-6 pb-5 bg-parchment-50/70 border-b border-stone-200">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {steps.map((step, idx) => {
            const isCompleted = idx < current;
            const isActive = idx === current;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setCurrent(idx)}
                className={`text-left p-3 rounded-2xl border transition-colors flex items-start gap-3 ${
                  isActive
                    ? 'bg-espresso-900 text-white border-espresso-900'
                    : isCompleted
                      ? 'bg-white text-espresso-900 border-stone-300 hover:bg-parchment-50'
                      : 'bg-white text-stone-500 border-stone-200 hover:border-stone-300 hover:text-espresso-900'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                    isActive
                      ? 'bg-white text-espresso-900'
                      : isCompleted
                        ? 'bg-espresso-900 text-white'
                        : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                </span>
                <div className="min-w-0">
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider block ${
                      isActive ? 'text-stone-300' : 'text-stone-400'
                    }`}
                  >
                    Langkah {idx + 1}
                  </span>
                  <span className="text-xs font-bold block truncate mt-0.5">{step.tag}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Subtle Progress Rail */}
        <div className="mt-4 h-1 w-full rounded-full bg-stone-200 overflow-hidden">
          <div
            className="h-full bg-espresso-900 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${((current + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Step Content Body */}
      <div className="p-6 sm:p-8">
        <div
          key={activeStep.id}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        >
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-parchment-50 text-stone-700 text-xs font-semibold border border-stone-200">
              <span className="text-gold-700">{activeStep.icon}</span>
              <span>{activeStep.tag}</span>
            </div>

            <div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-espresso-900">
                {activeStep.title}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-stone-500 mt-1">
                {activeStep.subtitle}
              </p>
            </div>

            <p className="text-sm text-stone-600 leading-relaxed">{activeStep.description}</p>

            <ul className="space-y-2 pt-1">
              {activeStep.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs sm:text-sm text-espresso-800">
                  <span className="w-5 h-5 rounded-full bg-parchment-100 flex items-center justify-center shrink-0 mt-0.5 text-espresso-900">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-parchment-50 text-espresso-900 p-6 border border-stone-200 space-y-4">
              <div className="flex items-center justify-between text-xs text-stone-500 border-b border-stone-200 pb-3">
                <span className="font-semibold uppercase tracking-wider">Hasil Tahap Ini</span>
                <span className="font-mono text-espresso-900 font-bold">
                  0{current + 1} / 0{steps.length}
                </span>
              </div>

              <div>
                <p className="text-xs text-stone-500">{activeStep.outcomeLabel}</p>
                <p className="text-lg font-extrabold text-espresso-900 mt-1 leading-snug">
                  {activeStep.outcomeValue}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-600 leading-relaxed">
                Seluruh angka langsung terhubung otomatis ke menu{' '}
                <strong className="text-espresso-900">Ringkasan</strong>,{' '}
                <strong className="text-espresso-900">Tren &amp; Analisis</strong>, dan{' '}
                <strong className="text-espresso-900">Daftar Belanja</strong> tanpa perlu rekap ulang di kertas atau Excel.
              </div>
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="mt-8 pt-5 border-t border-stone-200 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={current === 0}
            onClick={() => setCurrent((prev) => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 text-xs font-bold text-espresso-900 hover:bg-parchment-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Sebelumnya</span>
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={() => setCurrent((prev) => Math.min(steps.length - 1, prev + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white text-xs font-bold transition-colors"
            >
              <span>Langkah Berikutnya</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white text-xs font-bold transition-colors"
            >
              <span>{finishLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
