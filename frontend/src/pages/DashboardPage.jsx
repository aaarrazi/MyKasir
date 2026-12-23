import {
  ShoppingBag,
  Package,
  FileText,
  QrCode,
  Calculator,
} from 'lucide-react';
import { hapticTap } from '../lib/haptics';

/* Palet kartu pastel bertepi tegas dari Figma Explore Screen (node 1:749) */
const TILES = [
  {
    id: 'pos',
    title: 'Buat Pesanan (Kasir)',
    desc: 'Hitung belanjaan pembeli & terima pembayaran',
    icon: ShoppingBag,
    span: 'col-span-2 lg:col-span-3',
    cardClass: 'bg-[#53B175]/10 border-[#53B175]/70 hover:bg-[#53B175]/16',
    iconClass: 'bg-[#53B175] text-white shadow-[0_8px_18px_rgba(83,177,117,0.3)]',
  },
  {
    id: 'items',
    title: 'Atur Barang & Harga',
    desc: 'Tambah barang baru, ubah harga, atau foto',
    icon: Package,
    span: 'col-span-2 lg:col-span-3',
    cardClass: 'bg-[#F8A44C]/10 border-[#F8A44C]/70 hover:bg-[#F8A44C]/16',
    iconClass: 'bg-[#F8A44C] text-white shadow-[0_8px_18px_rgba(248,164,76,0.3)]',
  },
  {
    id: 'history',
    title: 'Riwayat Penjualan',
    desc: 'Catatan transaksi & omzet',
    icon: FileText,
    span: 'col-span-2 sm:col-span-1 lg:col-span-2',
    cardClass: 'bg-[#B7DFF5]/25 border-[#8AC7EB] hover:bg-[#B7DFF5]/35',
    iconClass: 'bg-[#3A94C8] text-white shadow-[0_8px_18px_rgba(58,148,200,0.28)]',
  },
  {
    id: 'qris',
    title: 'Pengaturan QRIS',
    desc: 'Atur foto QRIS toko',
    icon: QrCode,
    span: 'col-span-1 lg:col-span-2',
    cardClass: 'bg-[#F7A593]/22 border-[#F7A593] hover:bg-[#F7A593]/32',
    iconClass: 'bg-[#E86F58] text-white shadow-[0_8px_18px_rgba(232,111,88,0.28)]',
  },
  {
    id: 'calc',
    title: 'Kalkulator',
    desc: 'Hitung cepat angka besar',
    icon: Calculator,
    span: 'col-span-1 lg:col-span-2',
    cardClass: 'bg-[#D3B0E0]/25 border-[#D3B0E0] hover:bg-[#D3B0E0]/35',
    iconClass: 'bg-[#9B6AB2] text-white shadow-[0_8px_18px_rgba(155,106,178,0.28)]',
  },
];

export default function DashboardPage({ shop, onNavigate }) {
  return (
    <div className="pb-28">
      <div className="mb-4">
        <h2 className="text-[20px] sm:text-[22px] font-extrabold text-[#181725] leading-tight">
          Menu Utama — {shop?.name}
        </h2>
        <p className="text-xs sm:text-sm font-medium text-[#7C7C7C] mt-0.5">
          Pilih layanan yang ingin Anda gunakan hari ini
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
        {TILES.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => {
                hapticTap();
                onNavigate(tile.id);
              }}
              className={`${tile.span} ${tile.cardClass} rounded-[18px] border p-4 sm:p-6 min-h-[144px] sm:min-h-[168px] flex flex-col items-center justify-center text-center active:scale-[0.97] transition`}
            >
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-[16px] flex items-center justify-center mb-3 ${tile.iconClass}`}
              >
                <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.2} />
              </div>
              <span className="text-[15px] sm:text-[17px] font-bold text-[#181725] leading-snug">
                {tile.title}
              </span>
              <span className="text-[12px] sm:text-[13px] font-medium text-[#7C7C7C] mt-1">
                {tile.desc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
