import { LayoutGrid, ShoppingBag, ShoppingCart, Package, FileText } from 'lucide-react';
import { hapticTap } from '../lib/haptics';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Menu', icon: LayoutGrid },
  { id: 'pos', label: 'Kasir', icon: ShoppingBag },
  { id: 'cart', label: 'Keranjang', icon: ShoppingCart },
  { id: 'items', label: 'Barang', icon: Package },
  { id: 'history', label: 'Riwayat', icon: FileText },
];

export default function BottomNav({ currentPage, onNavigate, cartCount = 0 }) {
  return (
    <nav
      aria-label="Navigasi Utama"
      className="no-print fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E2E2] shadow-[0_-6px_24px_rgba(24,23,37,0.07)] nav-safe-bottom"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5 px-1.5 pt-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                hapticTap();
                onNavigate(item.id);
              }}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[52px] rounded-2xl active:scale-95 transition ${
                active ? 'text-[#53B175]' : 'text-[#181725]/60 hover:text-[#181725]'
              }`}
            >
              <div
                className={`relative flex items-center justify-center w-12 h-7 rounded-full transition ${
                  active ? 'bg-[#53B175]/14' : ''
                }`}
              >
                <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.5 : 2} />
                {item.id === 'cart' && cartCount > 0 && (
                  <span className="absolute -top-1 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#53B175] text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[11px] leading-none ${active ? 'font-extrabold' : 'font-semibold'}`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
