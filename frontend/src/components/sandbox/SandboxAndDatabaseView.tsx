import React, { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Play, Upload } from 'lucide-react';
import { SandboxProfileDTO } from '../../types/api';

interface SandboxAndDatabaseViewProps {
  profiles: SandboxProfileDTO[];
  activeProfileId: string;
  onSwitchProfile: (profileId: string, days: number) => Promise<void>;
  onUploadCSV: (file: File) => Promise<number>;
}

export const SandboxAndDatabaseView: React.FC<SandboxAndDatabaseViewProps> = ({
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

  return (
    <div className="space-y-6">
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

      {/* Custom CSV Ingestion Card */}
      <div className="bg-white rounded-3xl border border-parchment-200 p-6 shadow-sm space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-blue-700" />
          <h3 className="text-base font-extrabold text-espresso-900">
            Upload Dataset CSV Sendiri (Retrain Model ML)
          </h3>
        </div>
        <p className="text-stone-600 max-w-2xl">
          Unggah dataset transaksi penjualan milik sendiri atau dataset publik (format kolom wajib:{' '}
          <code className="font-mono bg-parchment-100 px-1.5 py-0.5 rounded">
            date, menu_id, portions_sold
          </code>
          ) untuk melatih ulang model prediksi secara otomatis.
        </p>
        <div>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white font-bold cursor-pointer">
            <Upload className="w-4 h-4 text-gold-400" />
            <span>Pilih File .CSV &amp; Latih Ulang Model</span>
            <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
          </label>
        </div>
        {uploadStatus && (
          <p className="text-xs font-semibold text-terracotta-700">{uploadStatus}</p>
        )}
      </div>
    </div>
  );
};
