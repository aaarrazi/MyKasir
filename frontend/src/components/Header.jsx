import { Store, LogOut, RefreshCw, ShoppingCart, Sparkles, User } from 'lucide-react';
import { hapticTap } from '../lib/haptics';

export default function Header({ user, activeShop, onSwitchShop, onOpenProfile, onLogout }) {
  const daysLeft = user?.subscription?.validUntil
    ? Math.max(0, Math.ceil((new Date(user.subscription.validUntil) - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  return (
    <header className="no-print sticky top-0 z-30 header-safe-top pb-2.5 sm:py-3 bg-white/95 backdrop-blur-md border-b sm:border border-[#E2E2E2] sm:rounded-[18px] px-3.5 sm:px-5 sm:mb-5 mb-2.5 shadow-[0_2px_12px_rgba(24,23,37,0.04)]">
      <div className="flex items-center justify-between gap-2">
        {/* Brand Logo -> klik untuk buka menu Profil Pengguna */}
        <button
          type="button"
          onClick={() => {
            hapticTap();
            onOpenProfile?.();
          }}
          aria-label="Buka Profil Pengguna"
          title="Buka Profil Pengguna"
          className="flex items-center gap-2.5 min-w-0 text-left rounded-[14px] -ml-1 pl-1 pr-2 py-0.5 hover:bg-[#F2F3F2] active:scale-[0.98] transition"
        >
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-[12px] sm:rounded-[14px] bg-[#53B175] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(83,177,117,0.28)]">
            <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.4} />
            {user && (
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-white text-[#53B175] border border-[#53B175]/40 flex items-center justify-center shadow-xs">
                <User className="w-2.5 h-2.5" strokeWidth={2.8} />
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-[16px] sm:text-xl font-extrabold text-[#181725] tracking-tight leading-tight truncate">
              {activeShop ? activeShop.name : 'MyKasir'}
            </h1>
            <p className="text-[11px] sm:text-xs font-medium text-[#7C7C7C] truncate leading-tight">
              {user ? `Profil: ${user.name}` : 'Kasir Ramah UMKM'}
            </p>
          </div>
        </button>

        {/* Actions (minimal 40-44px tap targets) */}
        {user && (
          <div className="flex items-center gap-2 shrink-0">
            {daysLeft !== null && (
              <span className="hidden sm:inline-flex items-center gap-1 bg-[#53B175]/12 text-[#2E7D4B] border border-[#53B175]/30 text-[11px] font-bold px-2.5 py-1 rounded-full">
                <Sparkles className="w-3 h-3" />
                {user.subscription.plan === 'TRIAL' ? `Trial ${daysLeft}h` : `${daysLeft}h`}
              </span>
            )}

            {activeShop && (
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onSwitchShop();
                }}
                aria-label="Ganti Toko"
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-bold text-[#2E7D4B] bg-[#53B175]/12 hover:bg-[#53B175]/20 active:scale-95 rounded-full transition"
              >
                <Store className="w-4 h-4 sm:hidden" />
                <RefreshCw className="w-3.5 h-3.5 hidden sm:inline" />
                <span>Toko</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                hapticTap();
                onLogout();
              }}
              title="Keluar akun"
              aria-label="Keluar akun"
              className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] sm:px-3.5 bg-[#F2F3F2] hover:bg-rose-50 hover:text-rose-700 active:scale-95 text-[#181725] text-xs sm:text-sm font-bold rounded-full transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
