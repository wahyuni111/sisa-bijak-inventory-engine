import React, { useState } from 'react';
import { CheckCircle2, Database, FileSpreadsheet, Play, Server, Upload } from 'lucide-react';
import { HealthResponse, SandboxProfileDTO } from '../../types/api';

interface SandboxAndDatabaseViewProps {
  health: HealthResponse | null;
  profiles: SandboxProfileDTO[];
  activeProfileId: string;
  onSwitchProfile: (profileId: string, days: number) => Promise<void>;
  onUploadCSV: (file: File) => Promise<number>;
}

export const SandboxAndDatabaseView: React.FC<SandboxAndDatabaseViewProps> = ({
  health,
  profiles,
  activeProfileId,
  onSwitchProfile,
  onUploadCSV,
}) => {
  const [simDays, setSimDays] = useState(365);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const handleProfileClick = async (profileId: string) => {
    setIsProcessing(true);
    setUploadStatus(null);
    try {
      await onSwitchProfile(profileId, simDays);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    try {
      const rows = await onUploadCSV(file);
      setUploadStatus(`Berhasil melatih ulang model dari ${rows} baris CSV (${file.name}).`);
    } catch (err) {
      setUploadStatus(`Gagal: ${err instanceof Error ? err.message : 'Error tidak diketahui'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const isMySQL = health?.database_backend.toLowerCase().includes('mysql');

  return (
    <div className="space-y-6">
      {/* XAMPP MySQL Status Card */}
      <div className="bg-white rounded-3xl border border-parchment-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-parchment-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-espresso-900 text-gold-400 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-espresso-900">
                Koneksi Database Backend (XAMPP MySQL / SQLite Fallback)
              </h3>
              <p className="text-xs text-stone-500">{health?.database_note}</p>
            </div>
          </div>

          <span
            className={`px-3 py-1.5 rounded-full text-xs font-extrabold border self-start ${
              isMySQL
                ? 'bg-gold-200 text-espresso-950 border-gold-400'
                : 'bg-parchment-100 text-stone-800 border-parchment-200'
            }`}
          >
            Aktif: {health?.database_backend || 'Checking...'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-parchment-50 border border-parchment-200 space-y-2">
            <p className="font-bold text-espresso-900 flex items-center gap-1.5">
              <Server className="w-4 h-4 text-terracotta-600" />
              Cara Menghubungkan ke XAMPP MySQL (phpMyAdmin):
            </p>
            <ol className="list-decimal list-inside space-y-1 text-stone-700 leading-relaxed">
              <li>Buka XAMPP Control Panel dan nyalakan modul <strong>Apache</strong> &amp; <strong>MySQL</strong>.</li>
              <li>
                Import file <code className="bg-parchment-200 px-1 rounded">database/xampp_mysql.sql</code> di phpMyAdmin (atau biarkan backend membuat database <code className="font-mono">sisa_bijak</code> otomatis saat startup).
              </li>
              <li>
                Salin <code className="bg-parchment-200 px-1 rounded">backend/.env.example</code> menjadi <code className="bg-parchment-200 px-1 rounded">backend/.env</code> dan atur <code className="font-mono">DB_BACKEND=mysql</code>.
              </li>
              <li>Saat profil di-generate di bawah, semua data stok, menu, BOM, dan 365 hari dummy sales langsung tersimpan ke MySQL XAMPP.</li>
            </ol>
          </div>

          <div className="p-4 rounded-2xl bg-parchment-50 border border-parchment-200 space-y-2">
            <p className="font-bold text-espresso-900 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-blue-700" />
              Upload Dataset CSV Sendiri (Retrain ML Langsung):
            </p>
            <p className="text-stone-600">
              Belum ada mitra? Anda juga bisa mengunggah dataset transaksi publik (format kolom wajib: <code className="font-mono">date, menu_id, portions_sold</code>).
            </p>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white font-bold cursor-pointer mt-2">
              <Upload className="w-4 h-4 text-gold-400" />
              <span>Pilih File .CSV &amp; Latih Ulang Model</span>
              <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
            </label>
            {uploadStatus && (
              <p className="text-xs font-semibold text-terracotta-700 mt-2">{uploadStatus}</p>
            )}
          </div>
        </div>
      </div>

      {/* Synthetic Profile Switcher (Tanpa Mitra) */}
      <div className="bg-white rounded-3xl border border-parchment-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-espresso-900">
              Generator Data Dummy &amp; Profil Simulasi Bisnis (Tanpa Mitra)
            </h3>
            <p className="text-xs text-stone-500">
              Pilih skenario usaha kuliner di bawah untuk men-generate data historis stok, opname, &amp; penjualan baru lalu melatih ulang kedua model ML.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs bg-parchment-100 px-3 py-1.5 rounded-xl">
            <span className="font-semibold text-stone-700">Durasi Simulasi:</span>
            <select
              value={simDays}
              onChange={(e) => setSimDays(Number(e.target.value))}
              className="bg-white border border-parchment-200 rounded-lg px-2 py-1 font-bold text-espresso-900"
            >
              <option value={180}>180 Hari</option>
              <option value={365}>365 Hari (1 Tahun)</option>
              <option value={540}>540 Hari</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {profiles.map((p) => {
            const isActive = p.profile_id === activeProfileId;
            return (
              <div
                key={p.profile_id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isActive
                    ? 'bg-gradient-to-br from-gold-50 to-terracotta-50 border-gold-400 shadow-gold-glow'
                    : 'bg-parchment-50 border-parchment-200 hover:border-gold-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-espresso-900 text-gold-300">
                      {p.profile_id}
                    </span>
                    {isActive && (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-terracotta-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-sm text-espresso-900 mt-3">{p.store_name}</h4>
                  <p className="text-xs text-stone-500 mt-1">{p.location}</p>
                  <p className="text-[11px] text-stone-600 mt-3">
                    {p.menus_count} Menu · {p.ingredients_count} Bahan Baku
                  </p>
                </div>

                <button
                  disabled={isProcessing}
                  onClick={() => handleProfileClick(p.profile_id)}
                  className="mt-4 w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 disabled:opacity-50 text-white text-xs font-bold transition-colors"
                >
                  <Play className="w-3.5 h-3.5 text-gold-400" />
                  <span>{isProcessing ? 'Generating & Training...' : 'Generate Dummy & Retrain'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
