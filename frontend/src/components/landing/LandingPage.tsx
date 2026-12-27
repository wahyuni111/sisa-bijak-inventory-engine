import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  CloudRain,
  Coffee,
  Croissant,
  LayoutDashboard,
  MessageSquareShare,
  PackageCheck,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { OrganicLogo } from '../layout/OrganicLogo';
import { ActiveTab } from '../layout/Header';
import {
  AnimatedContent,
  CountUp,
  DecryptedText,
  MarqueeStrip,
  RotatingText,
  ShinyText,
  SplitText,
} from '../reactbits/LightweightBits';
import { StepItem, Stepper } from '../reactbits/Stepper';

interface LandingPageProps {
  onEnterApp: (initialTab?: ActiveTab) => void;
}

const CAPABILITY_MARQUEE = [
  'Perkiraan Penjualan Harian',
  'Hitung Kebutuhan Bahan per Resep',
  'Peringatan Stok Rawan Basi',
  'Saran Diskon Habiskan Stok Menumpuk',
  'Deteksi Kebocoran Uang Dapur',
  'Cek Stok Tutup Toko < 3 Menit',
  'Kirim Daftar Belanja ke WhatsApp',
  'Pantauan 3 Hari · 1 Minggu · 1 Bulan',
  'Ubah Satuan kg ↔ gram & liter ↔ ml',
  'Simulasi Hujan, Hari Libur, & Promo',
];

const PROBLEM_SOLUTION_ITEMS = [
  {
    problemTitle: 'Belanja Bahan Masih "Kira-Kira"',
    problemDesc:
      'Belanja ke pasar atau supplier hanya berdasarkan perasaan tanpa melihat sisa kulkas dan perkiraan ramai-sepi, sehingga modal kerja mengendap di gudang.',
    solutionTitle: 'Keputusan Jelas: BELI, TAHAN, atau JANGAN BELI',
    solutionDesc:
      'Sistem menghitung berapa pasnya bahan yang harus dibeli, dan memberi tanda tegas "Jangan Beli Dulu" jika stok di gudang masih cukup untuk beberapa hari.',
    badge: 'Hemat Modal Belanja',
    icon: <ShoppingBag className="w-4 h-4 text-espresso-900" />,
  },
  {
    problemTitle: 'Susah Hitung Bahan Terpakai dari Nota Jualan',
    problemDesc:
      'Kasir mencatat 120 porsi terjual, tapi pemilik usaha sulit tahu pasti berapa liter susu, kg tepung, atau gram mentega yang seharusnya berkurang.',
    solutionTitle: 'Takaran Resep Dihitung Otomatis',
    solutionDesc:
      'Setiap porsi menu yang terjual atau diperkirakan laku otomatis diubah menjadi kebutuhan bahan mentah sesuai takaran resep usaha Anda.',
    badge: 'Resep Terhubung',
    icon: <Scale className="w-4 h-4 text-espresso-900" />,
  },
  {
    problemTitle: 'Bahan Segar Terlanjur Menumpuk Lalu Basi',
    problemDesc:
      'Susu segar, krim, atau bahan basah terlanjur dibeli kebanyakan hingga melewati masa simpan dan akhirnya terbuang percuma.',
    solutionTitle: 'Saran Promo Habiskan Stok Tanpa Rugi',
    solutionDesc:
      'Saat ada bahan rawan basi, sistem memilihkan menu paling cocok untuk menyalurkannya lengkap dengan target jual dan besaran diskon yang tetap untung di atas modal.',
    badge: 'Cegah Bahan Terbuang',
    icon: <Sparkles className="w-4 h-4 text-espresso-900" />,
  },
  {
    problemTitle: 'Uang Dapur Bocor Tanpa Ketahuan',
    problemDesc:
      'Bahan tumpah, takaran meleset, atau stok hilang diam-diam sering tidak terasa sampai keuntungan bulanan tiba-tiba menipis.',
    solutionTitle: 'Cocokkan Sisa Fisik vs Catatan Penjualan',
    solutionDesc:
      'Sisa bahan hasil timbang dapur langsung dibandingkan dengan catatan penjualan resep, lalu langsung terlihat berapa Rupiah potensi kebocorannya.',
    badge: 'Jaga Keuntungan',
    icon: <Wallet className="w-4 h-4 text-espresso-900" />,
  },
];

interface ModuleShowcaseItem {
  tabId: ActiveTab;
  name: string;
  shortLabel: string;
  audience: string;
  headline: string;
  description: string;
  bullets: string[];
  icon: React.ReactNode;
  preview: React.ReactNode;
}

const FAQ_ITEMS = [
  {
    q: 'Apakah staf dapur harus menimbang semua bahan baku setiap malam?',
    a: 'Tidak perlu. Di SISA-BIJAK, staf cukup menimbang bahan yang gampang basi (seperti susu segar, krim, atau bahan dingin) yang hanya butuh kurang dari 3 menit. Bahan awet seperti biji kopi, gula, tepung, atau sirup sudah terpotong otomatis dari catatan penjualan dan cukup dicek fisik seminggu sekali.',
  },
  {
    q: 'Apa bedanya SISA-BIJAK dengan aplikasi kasir biasa?',
    a: 'Aplikasi kasir biasa hanya mencatat uang masuk dan struk penjualan. SISA-BIJAK bekerja membantu dapur dan belanja Anda: memperkirakan penjualan ke depan sesuai cuaca/libur/promo, mengubahnya menjadi daftar belanja bahan baku yang pas, mencegah stok basi, dan mendeteksi selisih bahan di dapur.',
  },
  {
    q: 'Bagaimana jika ada bahan yang terlanjur menumpuk dan hampir kedaluwarsa?',
    a: 'Sistem akan menampilkan kotak "Saran Habiskan Stok yang Menumpuk". Di sana langsung keluar saran menu mana yang sebaiknya dipromokan, berapa porsi tambahan yang perlu dijual, dan berapa persen diskon aman agar toko tetap untung di atas modal bahan.',
  },
  {
    q: 'Apakah satuannya bisa diubah jika dapur saya memakai gram atau ml?',
    a: 'Bisa sekali. Di menu "Input Stok & Bahan → Atur Bahan & Takaran", Anda bisa mengganti satuan antara kg ke gram atau liter ke ml (termasuk pcs dan butir). Angka stok, cadangan aman, dan harga per satuan langsung menyesuaikan otomatis.',
  },
  {
    q: 'Apakah saya bisa langsung mencoba aplikasi ini tanpa memasukkan data toko dulu?',
    a: 'Bisa! Di dalam aplikasi sudah tersedia contoh data usaha lengkap selama 1 tahun untuk 2 jenis usaha (Kedai Kopi & Minuman serta Toko Roti & Pastry) yang bisa langsung Anda coba dan ganti kapan saja.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp }) => {
  const [selectedModule, setSelectedModule] = useState<ActiveTab>('overview');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const workflowSteps: StepItem[] = [
    {
      id: 'step-opname',
      tag: 'Cek Stok Tutup Toko',
      title: 'Catat Sisa Bahan Segar dalam < 3 Menit',
      subtitle: 'Dilakukan staf dapur atau kepala toko sebelum tutup',
      description:
        'Staf cukup memasukkan sisa bahan yang cepat basi memakai tombol tambah-kurang yang besar dan praktis. Bahan kering yang awet otomatis mengikuti catatan penjualan hari itu tanpa perlu ditimbang setiap malam.',
      highlights: [
        'Bahan gampang basi dipisahkan di paling atas agar tidak terlewat dicek',
        'Otomatis membandingkan sisa fisik kulkas dengan perkiraan dari catatan jualan',
        'Bisa tambah bahan baru & ubah satuan kg ↔ gram atau liter ↔ ml kapan saja',
      ],
      outcomeLabel: 'Hasil Tahap 1',
      outcomeValue: 'Catatan Stok Gudang Akurat & Selisih Dapur Terpantau',
      icon: <ClipboardCheck className="w-4 h-4" />,
    },
    {
      id: 'step-forecast',
      tag: 'Perkiraan Jualan & Stok',
      title: 'Tahu Perkiraan Ramai-Sepi & Bahan Rawan Basi',
      subtitle: 'Membaca kebiasaan toko, cuaca, hari libur, hingga promo',
      description:
        'Sistem memperkirakan berapa porsi menu yang akan laku untuk 3 hari, 1 minggu, atau 1 bulan ke depan. Cuaca hujan, tanggal merah, tanggal gajian, dan promo aktif ikut diperhitungkan agar hitungan tidak meleset.',
      highlights: [
        'Otomatis menyiapkan cadangan aman secukupnya jika mendadak ramai',
        'Memberi tanda jelas mana bahan yang hampir habis, aman, atau rawan basi',
        'Pemilik bisa menggeser simulasi hujan, hari libur, atau promo untuk lihat dampaknya',
      ],
      outcomeLabel: 'Hasil Tahap 2',
      outcomeValue: 'Perkiraan Porsi Laku & Peringatan Kondisi Tiap Bahan',
      icon: <CalendarClock className="w-4 h-4" />,
    },
    {
      id: 'step-shopping',
      tag: 'Daftar Belanja Pas',
      title: 'Otomatis Jadi Daftar Belanja Siap Kirim ke Supplier',
      subtitle: 'Takaran resep langsung dihitung jadi kebutuhan belanja bersih',
      description:
        'Perkiraan porsi menu langsung diubah menjadi kebutuhan bahan mentah sesuai takaran resep, ditambah cadangan aman, lalu dikurangi sisa bahan yang masih ada di gudang Anda.',
      highlights: [
        'Terpisah jelas mana yang BELI, TAHAN DULU, dan JANGAN BELI',
        'Langsung terlihat perkiraan anggaran belanja harian, mingguan, atau bulanan',
        'Salin daftar belanja berformat rapi ke WhatsApp supplier cukup 1 klik',
      ],
      outcomeLabel: 'Hasil Tahap 3',
      outcomeValue: 'Daftar Belanja Rapi Siap Kirim ke WhatsApp & Cetak PDF',
      icon: <ShoppingBag className="w-4 h-4" />,
    },
    {
      id: 'step-salvage',
      tag: 'Selamatkan Stok & Profit',
      title: 'Habiskan Stok Menumpuk & Tutup Kebocoran Dapur',
      subtitle: 'Tindakan nyata sebelum bahan basi atau modal tergerus',
      description:
        'Jika ada bahan yang terlanjur menumpuk, sistem langsung memberikan saran promo menu penyalur yang tetap untung. Di halaman Tren, Anda juga bisa melihat menu paling laris, menu sepi, dan bahan penyumbang selisih terbesar.',
      highlights: [
        'Saran diskon promo dihitung aman di atas modal bahan sehingga tidak jual rugi',
        'Tahu menu yang sepi peminat agar bahannya disiapkan saat ada pesanan saja',
        'Pantau berapa Rupiah modal belanja yang berhasil dihemat setiap minggu',
      ],
      outcomeLabel: 'Hasil Tahap 4',
      outcomeValue: 'Bahan Terbuang Berkurang & Keuntungan Usaha Lebih Terjaga',
      icon: <TrendingUp className="w-4 h-4" />,
    },
  ];

  const moduleShowcase: ModuleShowcaseItem[] = [
    {
      tabId: 'overview',
      name: 'Ringkasan & Simulasi Toko',
      shortLabel: 'Ringkasan',
      audience: 'Pemilik Usaha / Pengelola',
      headline: 'Satu Layar untuk Pantau Penghematan, Perkiraan Jualan, & Cuaca',
      description:
        'Begitu buka aplikasi, Anda langsung tahu berapa Rupiah uang belanja yang berhasil dihemat, perkiraan porsi laku, bahan apa yang jangan dibeli dulu, hingga simulasi bila besok hujan deras, tanggal merah, atau sedang promo.',
      bullets: [
        '4 Kartu Ringkas: Uang Belanja Dihemat, Perkiraan Terjual, Bahan Tak Perlu Beli, & Efisiensi Dapur',
        'Atur simulasi cuaca hujan, suhu, tanggal merah, promo, dan pilihan skala 3 Hari / 1 Minggu / 1 Bulan',
        'Grafik perkiraan penjualan harian + kotak saran promo untuk menghabiskan stok yang menumpuk',
      ],
      icon: <LayoutDashboard className="w-4 h-4" />,
      preview: (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3.5 rounded-xl bg-white border border-stone-200">
              <p className="text-[10px] font-semibold uppercase text-stone-500">Uang Belanja Dihemat</p>
              <p className="text-base font-extrabold text-espresso-900 mt-1">Rp 1.840.000</p>
              <p className="text-[10px] text-stone-500 mt-0.5">Karena tunda beli stok aman</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-stone-200">
              <p className="text-[10px] font-semibold uppercase text-stone-500">Bahan Tak Perlu Beli</p>
              <p className="text-base font-extrabold text-espresso-900 mt-1">3 Bahan</p>
              <p className="text-[10px] text-stone-500 mt-0.5">1 Rawan Basi · Tunda beli</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-espresso-900 flex items-center gap-1.5">
                <CloudRain className="w-3.5 h-3.5 text-stone-500" /> Simulasi Kondisi Toko
              </span>
              <span className="px-2 py-0.5 rounded-md bg-parchment-100 text-espresso-900 font-bold text-[10px]">
                Skala: 1 Minggu
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[10px]">
              <div className="p-2 rounded-lg bg-parchment-50 border border-stone-200">
                <span className="text-stone-500 block">Cuaca Besok</span>
                <strong className="text-espresso-900">Gerimis (20 mm)</strong>
              </div>
              <div className="p-2 rounded-lg bg-parchment-50 border border-stone-200">
                <span className="text-stone-500 block">Hari Kalender</span>
                <strong className="text-espresso-900">Tanggal Merah</strong>
              </div>
              <div className="p-2 rounded-lg bg-parchment-50 border border-stone-200">
                <span className="text-stone-500 block">Status Promo</span>
                <strong className="text-espresso-900">Ada Promo</strong>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      tabId: 'trends',
      name: 'Tren Usaha & Kebocoran Uang',
      shortLabel: 'Tren & Analisis',
      audience: 'Pemilik Usaha / Kepala Toko',
      headline: 'Lihat Menu Paling Laris, Menu Sepi, & Uang Bocor di Dapur',
      description:
        'Bandingkan kondisi usaha dalam 3 Hari, 1 Minggu, atau 1 Bulan terakhir. Langsung ketahuan menu mana yang paling menghasilkan, menu mana yang sepi peminat, serta bahan apa yang sering hilang atau menumpuk.',
      bullets: [
        'Daftar otomatis Menu Paling Laris (wajib jaga stok) vs Menu Sepi (buat saat dipesan saja)',
        'Grafik perbandingan nilai bahan terpakai vs uang yang mengendap karena stok berlebih',
        'Laporan kebocoran uang dapur lengkap dengan bahan penyebab selisih terbesar',
      ],
      icon: <TrendingUp className="w-4 h-4" />,
      preview: (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase text-stone-500">Menu Paling Laris</span>
              <p className="text-xs font-extrabold text-espresso-900 mt-0.5">Kopi Susu Gula Aren</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-extrabold text-espresso-900">482 porsi</p>
              <p className="text-[10px] text-stone-500">Prioritas jaga stok susu</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase text-stone-500">Deteksi Uang Bocor (1 Minggu)</span>
              <p className="text-xs font-extrabold text-espresso-900 mt-0.5">
                Susu Segar · selisih -2,4 liter
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-extrabold text-rose-700">Rp 52.800</p>
              <p className="text-[10px] text-stone-500">2x kejadian selisih besar</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200">
            <div className="flex items-center justify-between text-[10px] font-semibold text-stone-500 mb-2">
              <span>Penjualan Lalu vs Perkiraan Berikutnya</span>
              <span className="text-espresso-900 font-bold">1 Minggu</span>
            </div>
            <div className="grid grid-cols-5 gap-2 items-end h-16 pt-2">
              {[72, 95, 58, 84, 42].map((h, i) => (
                <div key={i} className="flex items-end gap-1 h-full">
                  <div
                    className="flex-1 bg-espresso-900 rounded-t"
                    style={{ height: `${h}%` }}
                  />
                  <div
                    className="flex-1 bg-stone-300 rounded-t"
                    style={{ height: `${Math.min(100, h + 10)}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      tabId: 'procurement',
      name: 'Daftar Belanja & Takaran Resep',
      shortLabel: 'Daftar Belanja',
      audience: 'Bagian Belanja & Pemilik',
      headline: 'Daftar Belanja Akurat Siap Kirim ke WhatsApp Supplier',
      description:
        'Tidak perlu lagi mencoret-coret nota belanja secara manual. Pisahkan bahan yang wajib dibeli hari ini dan bahan yang harus ditahan, sesuaikan takaran resep per menu, lalu salin daftar belanja rapi ke WhatsApp atau cetak PDF.',
      bullets: [
        'Filter cepat: Semua Bahan, Perlu Beli Esok, atau Tahan / Jangan Beli',
        'Atur takaran resep per porsi kapan saja saat ada perubahan menu atau gramasi',
        'Tombol 1-klik "Salin Daftar WhatsApp" siap tempel ke grup supplier + tombol Cetak / PDF',
      ],
      icon: <ShoppingBag className="w-4 h-4" />,
      preview: (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200">
            <span className="text-xs font-extrabold text-espresso-900">Saran Belanja Esok Hari</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg bg-espresso-900 text-white">
              <MessageSquareShare className="w-3 h-3" /> Salin ke WhatsApp
            </span>
          </div>

          {[
            { name: 'Susu Segar', qty: '+9,5 liter', cost: 'Rp 209.000', tag: 'Beli', dot: 'bg-blue-600' },
            { name: 'Biji Kopi Arabica', qty: '0 kg', cost: 'Hemat Rp 370rb', tag: 'Tahan Dulu', dot: 'bg-amber-500' },
            { name: 'Whipping Cream', qty: '0 liter', cost: 'Cukup 7 hari', tag: 'Jangan Beli', dot: 'bg-rose-600' },
          ].map((row) => (
            <div
              key={row.name}
              className="p-3 rounded-xl bg-white border border-stone-200 flex items-center justify-between text-xs"
            >
              <div>
                <p className="font-bold text-espresso-900">{row.name}</p>
                <p className="text-[10px] text-stone-500">{row.cost}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-extrabold text-espresso-900">{row.qty}</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-parchment-50 border border-stone-200 text-espresso-900">
                  <span className={`w-1.5 h-1.5 rounded-full ${row.dot}`} />
                  {row.tag}
                </span>
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      tabId: 'sales_sim',
      name: 'Simulasi Penjualan Harian',
      shortLabel: 'Simulasi Penjualan',
      audience: 'Kasir / Pemilik Usaha',
      headline: 'Catat Penjualan Menu & Lihat Potongan Stok Bahan Seketika',
      description:
        'Masukkan berapa porsi tiap menu yang terjual hari ini (atau pilih tombol cepat hari sepi, normal, atau ramai). Anda langsung melihat total omzet, modal bahan terpakai, peringatan jika bahan kurang, dan stok gudang langsung terpotong otomatis.',
      bullets: [
        'Input porsi terjual per menu + tombol cepat skenario hari sepi, normal, atau ramai',
        'Langsung hitung total omzet, modal bahan terpakai, dan bahan apa yang akan habis duluan',
        'Sekali simpan, sisa gudang otomatis terpotong dan Daftar Belanja langsung ikut diperbarui',
      ],
      icon: <Calculator className="w-4 h-4" />,
      preview: (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3.5 rounded-xl bg-white border border-stone-200">
              <span className="text-[10px] text-stone-500 uppercase font-semibold block">Perkiraan Omzet</span>
              <p className="text-sm font-extrabold text-espresso-900 mt-0.5">Rp 4.250.000</p>
              <p className="text-[10px] text-stone-500">145 porsi terjual</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-stone-200">
              <span className="text-[10px] text-stone-500 uppercase font-semibold block">Modal Bahan</span>
              <p className="text-sm font-extrabold text-espresso-900 mt-0.5">Rp 1.620.000</p>
              <p className="text-[10px] text-stone-600 font-semibold">Untung kotor 61,8%</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-espresso-900">Susu Segar</span>
              <span className="font-extrabold text-espresso-900">-16,4 liter</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-stone-500">
              <span>Stok awal: 11,0 L → Sisa: 0 L</span>
              <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                Kurang 5,4 L
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white border border-stone-200 text-[11px] text-stone-600">
            Saat disimpan, stok gudang otomatis terpotong &amp; saran belanja esok langsung menyesuaikan.
          </div>
        </div>
      ),
    },
    {
      tabId: 'inventory',
      name: 'Input Stok Dapur & Satuan',
      shortLabel: 'Input Stok & Bahan',
      audience: 'Staf Dapur / Barista Tutup Toko',
      headline: 'Cek Stok Tutup Toko Cepat & Ubah Satuan Otomatis',
      description:
        'Dibuat ringkas agar staf tidak kelelahan saat tutup toko. Bahan yang cepat basi ditaruh di bagian atas untuk ditimbang, sedangkan bahan kering otomatis mengikuti penjualan. Satuan takaran juga bisa diubah bebas sesuai kebiasaan dapur.',
      bullets: [
        'Tombol tambah-kurang praktis (-1, -0,5, +0,5, +1) dan tombol "Samakan ke Penjualan"',
        'Catatan selisih dapur otomatis menandai mana yang Sesuai, Selisih Kecil, atau Selisih Besar',
        'Tambah bahan baru dan ubah satuan (kg ↔ gram, liter ↔ ml) tanpa perlu hitung ulang manual',
      ],
      icon: <ClipboardCheck className="w-4 h-4" />,
      preview: (
        <div className="space-y-2.5">
          <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-espresso-900">Susu Segar</span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-parchment-50 text-espresso-900 border border-stone-200">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                Gampang Basi · Timbang Harian
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] bg-parchment-50 rounded-lg px-2.5 py-1.5 border border-stone-200">
              <span className="text-stone-500">Perkiraan Sisa dari Penjualan:</span>
              <strong className="text-espresso-900">11,4 liter</strong>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-espresso-900 block">Sirup Gula Aren</span>
              <span className="text-[10px] text-stone-500">Otomatis terpotong dari nota jualan</span>
            </div>
            <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-parchment-50 text-stone-700 border border-stone-200">
              Awet / Kering
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white border border-stone-200 text-[11px] text-stone-700 flex items-center gap-2">
            <Scale className="w-4 h-4 text-stone-500 shrink-0" />
            <span>Ubah satuan otomatis: <strong className="text-espresso-900">1,5 kg → 1500 gram</strong></span>
          </div>
        </div>
      ),
    },
  ];

  const activeModule =
    moduleShowcase.find((m) => m.tabId === selectedModule) || moduleShowcase[0];

  return (
    <div className="min-h-screen bg-parchment-50 text-espresso-900 flex flex-col">
      {/* ==================== STICKY TOP NAVBAR ==================== */}
      <header className="sticky top-0 z-40 w-full bg-parchment-50 border-b border-stone-200">
        <div className="w-full max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <OrganicLogo className="w-9 h-9" />
            <div>
              <span className="font-extrabold text-base sm:text-lg tracking-wide text-espresso-900 block leading-tight">
                SISA<span className="text-gold-700">-BIJAK</span>
              </span>
              <span className="text-[10px] font-medium text-stone-500 hidden sm:block">
                Asisten Stok &amp; Cegah Bahan Terbuang
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-stone-600">
            <a href="#tentang" className="hover:text-espresso-900 transition-colors">
              Kegunaan
            </a>
            <a href="#fitur" className="hover:text-espresso-900 transition-colors">
              Fitur Usaha
            </a>
            <a href="#cara-kerja" className="hover:text-espresso-900 transition-colors">
              Cara Kerja
            </a>
            <a href="#keunggulan" className="hover:text-espresso-900 transition-colors">
              Keunggulan
            </a>
            <a href="#faq" className="hover:text-espresso-900 transition-colors">
              FAQ
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onEnterApp('overview')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white text-xs font-bold transition-colors shrink-0"
          >
            <span>Masuk ke Aplikasi</span>
            <ArrowRight className="w-3.5 h-3.5 text-gold-300" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full">
        {/* ==================== HERO + MARQUEE (FULL FIRST SCREEN) ==================== */}
        <section className="min-h-[calc(100svh-4rem)] flex flex-col justify-between border-b border-stone-200">
          <div className="flex-1 flex items-center">
            <div className="w-full max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 py-12 lg:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16 items-center">
                {/* Hero Left Copy */}
                <div className="lg:col-span-7 space-y-6 xl:space-y-7">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-stone-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-gold-600" />
                    <ShinyText
                      text="Asisten Pengatur Stok & Belanja Bahan UMKM Kuliner"
                      className="text-xs sm:text-sm font-bold tracking-wide"
                    />
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-[3.4rem] font-extrabold text-espresso-900 leading-[1.12] tracking-tight">
                    <SplitText text="Kendalikan Stok Dapur & Hentikan Bahan Basi untuk" />{' '}
                    <span className="inline-block border-b-2 border-gold-500 pb-0.5 text-espresso-900">
                      <RotatingText
                        words={[
                          'Kedai Kopi',
                          'Toko Roti & Kue',
                          'Restoran & Kafe',
                          'UMKM Kuliner',
                        ]}
                      />
                    </span>
                  </h1>

                  <p className="text-sm sm:text-base xl:text-lg text-stone-600 leading-relaxed max-w-2xl">
                    <strong className="text-espresso-900">SISA-BIJAK</strong> membantu pemilik usaha
                    dan tim dapur mengatur belanja bahan baku dengan tepat. Dari catatan penjualan
                    harian, perkiraan cuaca &amp; hari libur, hingga sisa bahan di kulkas — semuanya
                    langsung diolah menjadi daftar belanja yang pas agar modal tidak mengendap dan
                    tidak ada bahan terbuang basi.
                  </p>

                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onEnterApp('overview')}
                      className="inline-flex items-center gap-2.5 px-6 sm:px-7 py-3.5 sm:py-4 rounded-2xl bg-espresso-900 hover:bg-espresso-800 text-white text-sm sm:text-base font-bold transition-colors"
                    >
                      <span>Masuk ke Aplikasi SISA-BIJAK</span>
                      <ArrowRight className="w-4 h-4 text-gold-300" />
                    </button>

                    <a
                      href="#cara-kerja"
                      className="inline-flex items-center gap-2 px-5 sm:px-6 py-3.5 sm:py-4 rounded-2xl bg-white hover:bg-stone-100 text-espresso-900 border border-stone-200 text-sm sm:text-base font-semibold transition-colors"
                    >
                      <BookOpen className="w-4 h-4 text-stone-500" />
                      <span>Pelajari Cara Kerja</span>
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm font-medium text-stone-600">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-stone-500" />
                      Siap Coba dengan Contoh Data 1 Tahun
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-stone-500" />
                      Cocok untuk Kedai Kopi &amp; Bakery
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-stone-500" />
                      Kirim Daftar Belanja ke WhatsApp
                    </span>
                  </div>
                </div>

                {/* Hero Right Decision Preview Card — Clean & Calm */}
                <div className="lg:col-span-5">
                  <AnimatedContent delayMs={80}>
                    <div className="rounded-3xl bg-white border border-stone-200 shadow-sm overflow-hidden">
                      <div className="bg-espresso-900 text-white px-6 py-5 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 block">
                            Contoh Saran Belanja Hari Ini
                          </span>
                          <h2 className="text-base font-bold mt-0.5 text-white">
                            Kedai Kopi &amp; Minuman
                          </h2>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-espresso-800 border border-stone-700 text-[11px] font-semibold text-stone-200">
                          Otomatis
                        </span>
                      </div>

                      <div className="p-5 sm:p-6 space-y-3.5">
                        <div className="p-4 rounded-2xl bg-parchment-50 border border-stone-200 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-espresso-900">
                              Susu Segar Pasteurisasi
                            </p>
                            <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5">
                              Sisa 11 L · Pakai esok 18,5 L · Tahan 4 hari
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-stone-200 text-espresso-900 text-[11px] font-bold shrink-0">
                            <span className="w-2 h-2 rounded-full bg-blue-600" />
                            BELI +10,2 L
                          </span>
                        </div>

                        <div className="p-4 rounded-2xl bg-parchment-50 border border-stone-200 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-espresso-900">
                              Biji Kopi Arabica
                            </p>
                            <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5">
                              Sisa 6,4 kg · Cukup 4–5 hari · Hemat Rp 370rb
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-stone-200 text-espresso-900 text-[11px] font-bold shrink-0">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            TAHAN DULU
                          </span>
                        </div>

                        <div className="p-4 rounded-2xl bg-parchment-50 border border-stone-200 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-espresso-900">
                              Whipping Cream Cair
                            </p>
                            <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5">
                              Sisa 8,5 L · Stok menumpuk &amp; rawan basi
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-stone-200 text-espresso-900 text-[11px] font-bold shrink-0">
                            <span className="w-2 h-2 rounded-full bg-rose-600" />
                            JANGAN BELI
                          </span>
                        </div>

                        <div className="p-4 rounded-2xl bg-white border border-stone-200 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-espresso-900">
                            <Sparkles className="w-3.5 h-3.5 text-gold-600" />
                            <span>Saran Promo Habiskan Stok Menumpuk</span>
                          </div>
                          <p className="text-xs text-stone-600 leading-relaxed">
                            Daripada <strong className="text-espresso-900">Whipping Cream</strong> terbuang basi, dorong jualan{' '}
                            <strong className="text-espresso-900">Iced Salted Caramel</strong> (+14 gelas/hari) dengan diskon{' '}
                            <strong className="text-espresso-900">15%</strong> — tetap untung di atas modal.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onEnterApp('procurement')}
                          className="w-full py-3 rounded-xl bg-parchment-50 hover:bg-stone-100 border border-stone-200 text-xs sm:text-sm font-bold text-espresso-900 flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <span>Lihat Daftar Belanja Lengkap</span>
                          <ArrowRight className="w-4 h-4 text-stone-500" />
                        </button>
                      </div>
                    </div>
                  </AnimatedContent>
                </div>
              </div>
            </div>
          </div>

          {/* Subtle Marquee anchored cleanly at bottom of first screen */}
          <div className="w-full bg-white py-4 border-t border-stone-200">
            <MarqueeStrip items={CAPABILITY_MARQUEE} />
          </div>
        </section>

        {/* ==================== METRICS STRIP (COUNTUP + DECRYPTED) ==================== */}
        <section className="w-full max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-16">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            <AnimatedContent delayMs={0}>
              <div className="h-full bg-white rounded-2xl p-5 border border-stone-200">
                <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-stone-500">
                  <DecryptedText text="DETEKSI STOK & BASI" />
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-espresso-900 mt-2">
                  <CountUp to={97.6} decimals={1} suffix="%" />
                </p>
                <p className="text-xs font-bold text-espresso-900 mt-1">
                  Ketepatan Peringatan Stok
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                  Tahu lebih awal mana bahan hampir habis, aman, atau rawan basi
                </p>
              </div>
            </AnimatedContent>

            <AnimatedContent delayMs={60}>
              <div className="h-full bg-white rounded-2xl p-5 border border-stone-200">
                <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-stone-500">
                  <DecryptedText text="PERKIRAAN JUALAN" />
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-espresso-900 mt-2">
                  <CountUp to={88.2} decimals={1} suffix="%" />
                </p>
                <p className="text-xs font-bold text-espresso-900 mt-1">
                  Ketepatan Tebakan Penjualan
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                  Membaca pola ramai/sepi, cuaca hujan, libur, hingga promo
                </p>
              </div>
            </AnimatedContent>

            <AnimatedContent delayMs={120}>
              <div className="h-full bg-white rounded-2xl p-5 border border-stone-200">
                <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-stone-500">
                  <DecryptedText text="CEK STOK TUTUP TOKO" />
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-espresso-900 mt-2">
                  <CountUp to={3} prefix="< " suffix=" mnt" />
                </p>
                <p className="text-xs font-bold text-espresso-900 mt-1">
                  Cepat untuk Staf Dapur
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                  Cukup timbang bahan segar; bahan kering ikut catatan jualan
                </p>
              </div>
            </AnimatedContent>

            <AnimatedContent delayMs={180}>
              <div className="h-full bg-white rounded-2xl p-5 border border-stone-200">
                <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-stone-500">
                  <DecryptedText text="SIAP LANGSUNG DICOBA" />
                </p>
                <p className="text-3xl sm:text-4xl font-extrabold text-espresso-900 mt-2">
                  <CountUp to={365} suffix=" Hari" />
                </p>
                <p className="text-xs font-bold text-espresso-900 mt-1">
                  Contoh Data Usaha Lengkap
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                  Bisa pantau dalam rentang 3 Hari, 1 Minggu, hingga 1 Bulan
                </p>
              </div>
            </AnimatedContent>
          </div>
        </section>

        {/* ==================== KEGUNAAN SISTEM (MASALAH VS SOLUSI) ==================== */}
        <section id="tentang" className="bg-white border-y border-stone-200 py-14 sm:py-20">
          <div className="w-full max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
            <AnimatedContent>
              <div className="max-w-3xl space-y-2.5">
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-stone-500">
                  Mengapa Usaha Kuliner Butuh SISA-BIJAK?
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-espresso-900">
                  Menutup 4 Kebocoran Uang Terbesar di Dapur Usaha Anda
                </h2>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Banyak kedai dan rumah makan terlihat ramai setiap hari, tetapi uang kas tetap
                  seret karena modal tertahan di stok menumpuk, bahan segar terbuang basi, atau
                  selisih dapur yang tidak pernah dicek. Ini solusi praktis dari SISA-BIJAK.
                </p>
              </div>
            </AnimatedContent>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {PROBLEM_SOLUTION_ITEMS.map((item, idx) => (
                <AnimatedContent key={item.problemTitle} delayMs={idx * 50}>
                  <div className="h-full rounded-3xl bg-parchment-50/70 border border-stone-200 p-6 flex flex-col justify-between gap-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-white border border-stone-200 flex items-center justify-center">
                        {item.icon}
                      </div>
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white border border-stone-200 text-stone-700">
                        {item.badge}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div className="p-3.5 rounded-2xl bg-white/70 border border-stone-200">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                          Masalah yang Sering Terjadi
                        </span>
                        <h3 className="text-sm font-bold text-espresso-900 mt-1">
                          {item.problemTitle}
                        </h3>
                        <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                          {item.problemDesc}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-white border border-stone-200 border-l-4 border-l-espresso-900">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gold-700 block">
                          Cara SISA-BIJAK Membantu
                        </span>
                        <h4 className="text-sm font-extrabold text-espresso-900 mt-1">
                          {item.solutionTitle}
                        </h4>
                        <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                          {item.solutionDesc}
                        </p>
                      </div>
                    </div>
                  </div>
                </AnimatedContent>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== INTERACTIVE MODULE SHOWCASE ==================== */}
        <section id="fitur" className="w-full max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20 space-y-8">
          <AnimatedContent>
            <div className="max-w-2xl space-y-2.5">
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-stone-500">
                Isi Menu di Dalam Aplikasi
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-espresso-900">
                5 Menu Utama untuk Pemilik Usaha, Kasir, &amp; Tim Dapur
              </h2>
              <p className="text-sm text-stone-600">
                Klik salah satu menu di bawah untuk melihat kegunaannya sebelum Anda masuk ke dalam
                aplikasi.
              </p>
            </div>
          </AnimatedContent>

          {/* Module Selector Tabs */}
          <div className="flex flex-wrap gap-2">
            {moduleShowcase.map((mod) => {
              const active = mod.tabId === selectedModule;
              return (
                <button
                  key={mod.tabId}
                  type="button"
                  onClick={() => setSelectedModule(mod.tabId)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-espresso-900 text-white border-espresso-900'
                      : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100 hover:text-espresso-900'
                  }`}
                >
                  <span className={active ? 'text-gold-300' : 'text-stone-400'}>
                    {mod.icon}
                  </span>
                  <span>{mod.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Active Module Card */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-parchment-100 text-espresso-900">
                    {activeModule.name}
                  </span>
                  <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-stone-200 text-stone-600">
                    Cocok untuk: {activeModule.audience}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold text-espresso-900">
                  {activeModule.headline}
                </h3>

                <p className="text-sm text-stone-600 leading-relaxed">
                  {activeModule.description}
                </p>

                <ul className="space-y-2.5 pt-1">
                  {activeModule.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-espresso-800"
                    >
                      <CheckCircle2 className="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onEnterApp(activeModule.tabId)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-white text-xs font-bold transition-colors"
                  >
                    <span>Buka Menu {activeModule.shortLabel}</span>
                    <ArrowRight className="w-4 h-4 text-gold-300" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl bg-parchment-50 border border-stone-200 p-5">
                  <div className="flex items-center justify-between text-[11px] text-stone-500 pb-3 mb-3 border-b border-stone-200">
                    <span className="font-bold text-espresso-900">
                      Contoh Tampilan · {activeModule.shortLabel}
                    </span>
                    <span className="font-medium text-[10px] text-stone-500">
                      Tampilan Aplikasi
                    </span>
                  </div>
                  {activeModule.preview}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== INTERACTIVE STEPPER (CARA KERJA) ==================== */}
        <section id="cara-kerja" className="bg-white border-y border-stone-200 py-14 sm:py-20">
          <div className="w-full max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 space-y-8">
            <AnimatedContent>
              <div className="max-w-3xl space-y-2.5">
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-stone-500">
                  Alur Pemakaian Sehari-Hari
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-espresso-900">
                  Cara Kerja SISA-BIJAK dari Tutup Toko sampai Belanja Esok Pagi
                </h2>
                <p className="text-sm text-stone-600">
                  Klik langkah 1 sampai 4 di bawah untuk melihat bagaimana catatan dapur sederhana
                  berubah menjadi daftar belanja hemat.
                </p>
              </div>
            </AnimatedContent>

            <Stepper
              steps={workflowSteps}
              onFinish={() => onEnterApp('overview')}
              finishLabel="Masuk ke Aplikasi & Coba Sekarang"
            />
          </div>
        </section>

        {/* ==================== KEUNGGULAN, ARTI WARNA & CONTOH USAHA ==================== */}
        <section id="keunggulan" className="w-full max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20 space-y-10">
          <AnimatedContent>
            <div className="max-w-3xl space-y-2.5">
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-stone-500">
                Cara Sistem Menghitung untuk Anda
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-espresso-900">
                Pintar di Belakang Layar, Tetap Sederhana Dipakai di Toko
              </h2>
              <p className="text-sm text-stone-600">
                Anda tidak perlu pusing dengan rumus rumit. SISA-BIJAK otomatis mempelajari pola
                jualan dan masa simpan bahan toko Anda, lalu menyajikannya dalam tanda yang langsung
                bisa dipakai belanja.
              </p>
            </div>
          </AnimatedContent>

          {/* 2 Smart Capabilities Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AnimatedContent delayMs={0}>
              <div className="h-full bg-white rounded-3xl border border-stone-200 p-6 sm:p-7 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-parchment-50 border border-stone-200 flex items-center justify-center text-espresso-900">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
                        Keunggulan 1 · Tebak Kebutuhan
                      </span>
                      <h3 className="text-base font-extrabold text-espresso-900">
                        Membaca Pola Ramai &amp; Sepi Toko Anda
                      </h3>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-parchment-100 text-espresso-900 shrink-0">
                    88,2% Tepat
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                  Belanja tidak lagi asal tebak. Sistem mengingat kebiasaan penjualan toko dari hari
                  ke hari, lalu menambahkan <strong className="text-espresso-900">cadangan aman otomatis</strong> secukupnya agar
                  dapur tidak kehabisan bahan saat tiba-tiba ramai.
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    'Kebiasaan Jualan Mingguan',
                    'Ramai Akhir Pekan',
                    'Tanggal Merah & Libur',
                    'Tanggal Gajian',
                    'Cuaca Hujan & Panas',
                    'Saat Ada Promo Toko',
                  ].map((feat) => (
                    <span
                      key={feat}
                      className="px-2.5 py-1 rounded-lg bg-parchment-50 border border-stone-200 text-[11px] font-medium text-stone-700"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              </div>
            </AnimatedContent>

            <AnimatedContent delayMs={80}>
              <div className="h-full bg-white rounded-3xl border border-stone-200 p-6 sm:p-7 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-parchment-50 border border-stone-200 flex items-center justify-center text-espresso-900">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
                        Keunggulan 2 · Jaga Kesegaran Stok
                      </span>
                      <h3 className="text-base font-extrabold text-espresso-900">
                        Deteksi Dini Stok Hampir Habis &amp; Rawan Basi
                      </h3>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-parchment-100 text-espresso-900 shrink-0">
                    97,6% Tepat
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                  Setiap bahan baku dibandingkan antara <strong className="text-espresso-900">sisa di gudang</strong>,{' '}
                  <strong className="text-espresso-900">kecepatan pemakaian harian</strong>, dan{' '}
                  <strong className="text-espresso-900">umur simpannya</strong>. Anda langsung melihat 4 status kondisi yang jelas
                  sebelum memutuskan belanja:
                </p>

                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-semibold text-espresso-900">
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-parchment-50 border border-stone-200">
                    <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                    Stok Hampir Habis
                  </span>
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-parchment-50 border border-stone-200">
                    <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                    Belanja Normal
                  </span>
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-parchment-50 border border-stone-200">
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                    Stok Masih Banyak
                  </span>
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-parchment-50 border border-stone-200">
                    <span className="w-2 h-2 rounded-full bg-rose-800 shrink-0" />
                    Rawan Basi / Menumpuk
                  </span>
                </div>
              </div>
            </AnimatedContent>
          </div>

          {/* Color Decision Guide + Ready Store Profiles (Clean Neutral Cards) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <AnimatedContent className="lg:col-span-7" delayMs={60}>
              <div className="h-full rounded-3xl bg-white border border-stone-200 p-6 sm:p-7 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Panduan Arti 3 Tanda Keputusan Belanja di Aplikasi
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-parchment-50 border border-stone-200 space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-espresso-900">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                      Biru · Beli
                    </span>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Stok mulai menipis. Pesan ke supplier sesuai jumlah pas yang disarankan sistem.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-parchment-50 border border-stone-200 space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-espresso-900">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      Emas · Tahan Dulu
                    </span>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Stok gudang masih aman untuk beberapa hari ke depan. Tunda pembelian dulu.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-parchment-50 border border-stone-200 space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-espresso-900">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                      Merah · Jangan Beli
                    </span>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Stok menumpuk &amp; rawan basi. Ikuti saran promo agar bahan cepat terjual.
                    </p>
                  </div>
                </div>
              </div>
            </AnimatedContent>

            <AnimatedContent className="lg:col-span-5" delayMs={120}>
              <div className="h-full rounded-3xl bg-white border border-stone-200 p-6 sm:p-7 space-y-4">
                <div className="flex items-center gap-2 text-stone-500 text-xs font-bold uppercase tracking-wider">
                  <PackageCheck className="w-4 h-4 text-espresso-900" />
                  <span>2 Contoh Usaha Siap Dicoba</span>
                </div>
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-parchment-50 border border-stone-200 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-stone-200 text-espresso-900 flex items-center justify-center shrink-0">
                      <Coffee className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-espresso-900">
                        Kedai Kopi &amp; Minuman
                      </h4>
                      <p className="text-[11px] text-stone-600 mt-0.5">
                        Susu segar, oat milk, whipping cream, biji kopi, sirup gula aren, matcha,
                        hingga bubuk cokelat.
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-parchment-50 border border-stone-200 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-stone-200 text-espresso-900 flex items-center justify-center shrink-0">
                      <Croissant className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-espresso-900">
                        Toko Roti &amp; Pastry
                      </h4>
                      <p className="text-[11px] text-stone-600 mt-0.5">
                        Menu croissant, brioche, pain au chocolat, bomboloni, dan burnt cheesecake
                        beserta takaran resepnya.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </AnimatedContent>
          </div>
        </section>

        {/* ==================== FAQ ACCORDION ==================== */}
        <section id="faq" className="bg-white border-t border-stone-200 py-14 sm:py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <AnimatedContent>
              <div className="text-center space-y-2">
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-stone-500">
                  Pertanyaan Umum
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-espresso-900">
                  Hal yang Sering Ditanyakan Pemilik Usaha
                </h2>
              </div>
            </AnimatedContent>

            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={item.q}
                    className={`rounded-2xl border transition-colors ${
                      isOpen
                        ? 'bg-parchment-50 border-stone-300'
                        : 'bg-white border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4"
                    >
                      <span className="text-sm font-bold text-espresso-900">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-stone-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-espresso-900' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-200/80 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== FINAL CTA BANNER ==================== */}
        <section className="w-full max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-16">
          <AnimatedContent>
            <div className="rounded-3xl bg-espresso-900 text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-2xl space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider">
                  <ShinyText
                    text="Siap Menghemat Modal Belanja & Mencegah Bahan Basi?"
                    variant="light"
                  />
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                  Masuk ke Aplikasi SISA-BIJAK &amp; Coba Langsung Sekarang
                </h2>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  Lihat ringkasan penghematan, coba geser simulasi cuaca &amp; hari libur, atur
                  takaran resep, atau praktikkan cek stok tutup toko secara langsung.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onEnterApp('overview')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-parchment-100 text-espresso-900 text-sm font-extrabold transition-colors"
                >
                  <span>Masuk ke Aplikasi Utama</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('inventory')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-espresso-800 hover:bg-stone-800 text-stone-200 border border-stone-700 text-xs font-bold transition-colors"
                >
                  <ClipboardCheck className="w-4 h-4 text-gold-300" />
                  <span>Langsung ke Input Stok Dapur</span>
                </button>
              </div>
            </div>
          </AnimatedContent>
        </section>
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="border-t border-stone-200 bg-white py-6">
        <div className="w-full max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <div className="flex items-center gap-2.5">
            <OrganicLogo className="w-7 h-7" />
            <span className="font-bold text-espresso-900">
              SISA-BIJAK — Asisten Stok &amp; Kontrol Sisa Bahan Usaha Kuliner
            </span>
          </div>
          <span>Pantau Stok · Cegah Bahan Terbuang · Jaga Keuntungan Usaha</span>
        </div>
      </footer>
    </div>
  );
};
