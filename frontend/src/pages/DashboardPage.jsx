import {
  ShoppingBag,
  Package,
  FileText,
  QrCode,
  Calculator,
  ChevronRight,
} from 'lucide-react';
import { hapticTap } from '../lib/haptics';

const PRIMARY_ACTIONS = [
  {
    id: 'pos',
    title: 'Buat Pesanan (Kasir)',
    desc: 'Hitung belanjaan pembeli & terima pembayaran',
    icon: ShoppingBag,
    cardClass: 'bg-[#53B175]/10 border-[#53B175]/60 hover:bg-[#53B175]/16',
    iconClass: 'bg-[#53B175] text-white shadow-[0_6px_14px_rgba(83,177,117,0.3)]',
  },
  {
    id: 'items',
    title: 'Atur Barang & Harga',
    desc: 'Tambah barang baru, ubah harga, atau foto',
    icon: Package,
    cardClass: 'bg-[#F8A44C]/10 border-[#F8A44C]/60 hover:bg-[#F8A44C]/16',
    iconClass: 'bg-[#F8A44C] text-white shadow-[0_6px_14px_rgba(248,164,76,0.3)]',
  },
];

const SECONDARY_TILES = [
  {
    id: 'history',
    title: 'Riwayat',
    desc: 'Omzet & struk',
    icon: FileText,
    cardClass: 'bg-[#B7DFF5]/25 border-[#8AC7EB] hover:bg-[#B7DFF5]/35',
    iconClass: 'bg-[#3A94C8] text-white shadow-[0_6px_14px_rgba(58,148,200,0.28)]',
  },
  {
    id: 'qris',
    title: 'QRIS Toko',
    desc: 'Atur kode QR',
    icon: QrCode,
    cardClass: 'bg-[#F7A593]/22 border-[#F7A593] hover:bg-[#F7A593]/32',
    iconClass: 'bg-[#E86F58] text-white shadow-[0_6px_14px_rgba(232,111,88,0.28)]',
  },
  {
    id: 'calc',
    title: 'Kalkulator',
    desc: 'Hitung cepat',
    icon: Calculator,
    cardClass: 'bg-[#D3B0E0]/25 border-[#D3B0E0] hover:bg-[#D3B0E0]/35',
    iconClass: 'bg-[#9B6AB2] text-white shadow-[0_6px_14px_rgba(155,106,178,0.28)]',
  },
];

export default function DashboardPage({ shop, onNavigate }) {
  return (
    <div className="pb-24 space-y-3.5">
      <div>
        <h2 className="text-[18px] sm:text-[22px] font-extrabold text-[#181725] leading-tight">
          Menu Utama
        </h2>
        <p className="text-xs sm:text-sm font-medium text-[#7C7C7C] mt-0.5">
          Pilih layanan untuk {shop?.name}
        </p>
      </div>

      {/* Aksi Utama: Horizontal Action Cards di HP agar langsung muat 1 layar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4">
        {PRIMARY_ACTIONS.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => {
                hapticTap();
                onNavigate(tile.id);
              }}
              className={`${tile.cardClass} rounded-[18px] border p-3.5 sm:p-5 flex items-center justify-between gap-3 text-left active:scale-[0.98] transition`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-[15px] flex items-center justify-center shrink-0 ${tile.iconClass}`}
                >
                  <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] sm:text-[17px] font-extrabold text-[#181725] leading-snug truncate">
                    {tile.title}
                  </div>
                  <div className="text-xs sm:text-[13px] font-medium text-[#7C7C7C] mt-0.5 line-clamp-1">
                    {tile.desc}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[#181725]/45 shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Menu Pendukung: 3 kolom ringkas */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {SECONDARY_TILES.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => {
                hapticTap();
                onNavigate(tile.id);
              }}
              className={`${tile.cardClass} rounded-[18px] border px-2.5 py-4 sm:p-5 min-h-[116px] sm:min-h-[144px] flex flex-col items-center justify-center text-center active:scale-[0.97] transition`}
            >
              <div
                className={`w-11 h-11 sm:w-13 sm:h-13 rounded-[14px] flex items-center justify-center mb-2.5 ${tile.iconClass}`}
              >
                <Icon className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.2} />
              </div>
              <span className="text-[13px] sm:text-[16px] font-extrabold text-[#181725] leading-tight">
                {tile.title}
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-[#7C7C7C] mt-0.5 leading-tight">
                {tile.desc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
