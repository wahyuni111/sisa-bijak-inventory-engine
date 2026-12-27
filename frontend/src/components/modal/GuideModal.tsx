import React from 'react';
import { BookOpen, Calculator, ClipboardEdit, ShoppingBag, TrendingUp, X } from 'lucide-react';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const steps = [
    {
      icon: <Calculator className="w-5 h-5 text-emerald-700" />,
      title: '1. Simulasi Penjualan Harian (Potong Stok Otomatis)',
      desc: 'Buka menu "Simulasi Penjualan" untuk menginput berapa porsi tiap menu yang terjual hari ini tanpa sistem kasir rumit. Sistem otomatis menghitung dan memotong stok bahan baku gudang sesuai takaran resep (BOM).',
    },
    {
      icon: <ClipboardEdit className="w-5 h-5 text-terracotta-600" />,
      title: '2. Input Stok & Takaran Bahan (Setiap Tutup Toko)',
      desc: 'Masuk ke menu "Input Stok & Bahan". Staf dapur cukup menimbang bahan yang gampang basi (seperti susu, cream, atau bahan segar). Bahan yang awet otomatis terhitung dari catatan penjualan. Anda juga bisa menambah bahan baru dan mengubah satuan takaran (kg, gram, liter, ml, pcs).',
    },
    {
      icon: <TrendingUp className="w-5 h-5 text-gold-700" />,
      title: '3. Pantau Tren Menu, Stok, & Kebocoran Uang',
      desc: 'Di menu "Tren & Analisis", pilih skala waktu 3 Hari, 1 Minggu, atau 1 Bulan. Anda langsung melihat menu mana yang paling laris, menu mana yang sepi (buat saat ada pesanan saja), bahan apa yang terlalu sering menumpuk, dan berapa perkiraan uang yang hilang akibat selisih dapur.',
    },
    {
      icon: <ShoppingBag className="w-5 h-5 text-blue-700" />,
      title: '4. Belanja Pas Sesuai Kebutuhan (Jangan Beli yang Menumpuk)',
      desc: 'Buka "Daftar Belanja" atau "Ringkasan". Sistem otomatis memisahkan bahan mana yang wajib dibeli hari ini dan bahan mana yang harus ditahan/jangan dibeli dulu agar tidak kedaluwarsa. Anda juga bisa melihat saran promo untuk menghabiskan stok yang telanjur menumpuk.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso-950/70 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-parchment-200 overflow-hidden">
        <div className="p-5 sm:p-6 bg-espresso-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-400/20 border border-gold-400/40 flex items-center justify-center text-gold-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Panduan Penggunaan SISA-BIJAK</h3>
              <p className="text-xs text-stone-400">
                Panduan singkat untuk Pemilik Usaha &amp; Kepala Toko / Dapur
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-espresso-800 hover:bg-stone-700 flex items-center justify-center text-stone-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {steps.map((s) => (
            <div
              key={s.title}
              className="p-4 rounded-2xl bg-parchment-50 border border-parchment-200 flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-white border border-parchment-200 flex items-center justify-center shrink-0">
                {s.icon}
              </div>
              <div>
                <h4 className="font-bold text-sm text-espresso-900">{s.title}</h4>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}

          <div className="p-4 rounded-2xl bg-gold-50 border border-gold-200 text-xs text-espresso-800">
            <strong>Arti Warna Keputusan Belanja:</strong>{' '}
            <span className="font-bold text-blue-800">Biru (Beli)</span> = stok mulai menipis dan perlu pesan ke supplier;{' '}
            <span className="font-bold text-gold-800">Kuning Emas (Tahan Dulu)</span> = stok masih cukup untuk beberapa hari;{' '}
            <span className="font-bold text-rose-800">Merah (Jangan Beli Dulu)</span> = stok menumpuk dan rawan basi jika ditambah lagi.
          </div>
        </div>

        <div className="p-4 bg-parchment-50 border-t border-parchment-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-espresso-900 hover:bg-espresso-800 text-white rounded-xl text-xs font-bold"
          >
            Mengerti, Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
};
