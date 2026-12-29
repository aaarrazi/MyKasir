import { useState, useEffect } from 'react';
import { Search, ShoppingCart, Plus, Minus, Loader2, ArrowRight, X } from 'lucide-react';
import BackBar from '../components/BackBar';
import BottomSheet from '../components/BottomSheet';
import { api } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { hapticTap } from '../lib/haptics';

export default function PosPage({
  shop,
  cart,
  onAddItem,
  onAdjustItemQty,
  onGoToCart,
  onBack,
  showToast,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [kgTarget, setKgTarget] = useState(null);
  const [kgInput, setKgInput] = useState('1');

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const itemsData = await api.getItems(shop.id);
        if (mounted) setItems(itemsData);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [shop.id]);

  const totalCount = cart.reduce((sum, c) => sum + (c.satuan === 'kg' ? 1 : c.qty), 0);
  const totalPrice = cart.reduce((sum, c) => sum + Math.round(c.harga * c.qty), 0);

  function handleSelectItem(item) {
    if (item.satuan === 'kg') {
      hapticTap();
      setKgTarget(item);
      setKgInput('1');
      return;
    }
    onAddItem(item, 1);
    showToast(`${item.nama} masuk keranjang`);
  }

  function confirmKgAdd(e) {
    e.preventDefault();
    const qty = parseFloat(kgInput);
    if (Number.isNaN(qty) || qty <= 0) return;
    const rounded = Math.round(qty * 100) / 100;
    onAddItem(kgTarget, rounded);
    showToast(`${rounded} kg ${kgTarget.nama} masuk keranjang`);
    setKgTarget(null);
  }

  const filteredItems = items.filter((i) =>
    i.nama.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className={cart.length > 0 ? 'pb-40 sm:pb-28' : 'pb-24'}>
      <BackBar
        title="Kasir"
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onGoToCart();
            }}
            className="hidden sm:inline-flex items-center gap-1.5 bg-[#53B175] hover:bg-[#489E67] active:scale-95 text-white font-bold text-sm px-4 py-2 rounded-full shadow-[0_6px_14px_rgba(83,177,117,0.28)] transition"
          >
            <ShoppingCart className="w-4 h-4" />
            Keranjang
            {totalCount > 0 && (
              <span className="bg-[#489E67] text-white text-[11px] font-extrabold px-2 py-0.5 rounded-full">
                {totalCount}
              </span>
            )}
          </button>
        }
      />

      {error && (
        <div className="mb-3 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
          {error}
        </div>
      )}

      {/* Sticky Search Bar di HP */}
      <div className="sticky top-[56px] sm:static z-20 bg-[#FCFCFC]/95 backdrop-blur-sm py-1.5 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 sm:py-0 sm:mb-4 mb-2">
        <div className="relative">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#181725]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari barang di toko..."
            className="w-full h-[44px] sm:h-[48px] pl-10 sm:pl-12 pr-10 text-sm sm:text-base font-semibold text-[#181725] bg-[#F2F3F2] rounded-[13px] focus:outline-none focus:ring-2 focus:ring-[#53B175]/40 placeholder:text-[#7C7C7C]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Hapus pencarian"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#7C7C7C] rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Grid Produk 3 kolom ringkas di HP (muat 6-9 barang sekaligus) */}
      {loading ? (
        <div className="bg-white rounded-[16px] border border-[#E2E2E2] py-12 text-center text-[#7C7C7C] text-sm">
          <Loader2 className="w-7 h-7 animate-spin mx-auto mb-2 text-[#53B175]" />
          Memuat barang toko...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-[16px] border border-dashed border-[#E2E2E2] py-12 px-4 text-center text-[#7C7C7C]">
          <p className="font-bold text-[#181725]">Barang tidak ditemukan.</p>
          <p className="text-xs sm:text-sm mt-1">
            Tambahkan barang di menu &ldquo;Barang&rdquo; pada navigasi bawah.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
          {filteredItems.map((item) => {
            const inCart = cart.find((c) => c.id === item.id);
            return (
              <div
                key={item.id}
                onClick={() => handleSelectItem(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleSelectItem(item);
                }}
                className={`bg-white rounded-[14px] sm:rounded-[16px] border p-1.5 sm:p-2.5 flex flex-col justify-between gap-1.5 cursor-pointer active:scale-[0.97] transition shadow-[0_2px_8px_rgba(24,23,37,0.03)] ${
                  inCart
                    ? 'border-[#53B175] ring-1 ring-[#53B175]/35 bg-[#53B175]/[0.03]'
                    : 'border-[#E2E2E2] hover:border-[#53B175]'
                }`}
              >
                <div>
                  <div className="relative aspect-square w-full rounded-[10px] bg-[#F6F7F6] overflow-hidden mb-1.5">
                    <img
                      src={item.gambar || '/placeholder.svg'}
                      alt={item.nama}
                      onError={(e) => {
                        e.currentTarget.src = '/placeholder.svg';
                      }}
                      className="w-full h-full object-cover"
                    />
                    {inCart && (
                      <span className="absolute top-1 right-1 bg-[#53B175] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shadow leading-none">
                        {inCart.qty}
                        {item.satuan === 'kg' ? 'kg' : ''}
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-[#181725] text-[12px] sm:text-[13.5px] leading-tight line-clamp-2">
                    {item.nama}
                  </div>
                </div>

                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="font-extrabold text-[#53B175] text-[12px] sm:text-[14px] leading-tight tabular-nums truncate">
                      {formatRupiah(item.harga)}
                    </span>
                    <span className="text-[10px] font-medium text-[#7C7C7C] shrink-0">
                      /{item.satuan}
                    </span>
                  </div>

                  {inCart && item.satuan !== 'kg' && onAdjustItemQty ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center justify-between bg-[#53B175]/12 rounded-[9px] p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => onAdjustItemQty(item.id, -1)}
                        aria-label={`Kurangi ${item.nama}`}
                        className="w-7 h-7 rounded-[7px] bg-white text-[#181725] active:scale-95 flex items-center justify-center shadow-xs"
                      >
                        <Minus className="w-3.5 h-3.5" strokeWidth={2.6} />
                      </button>
                      <span className="text-xs font-extrabold text-[#181725] tabular-nums">
                        {inCart.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdjustItemQty(item.id, 1)}
                        aria-label={`Tambah ${item.nama}`}
                        className="w-7 h-7 rounded-[7px] bg-[#53B175] text-white active:scale-95 flex items-center justify-center shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Thumb-Zone Cart Bar */}
      {cart.length > 0 && (
        <div className="no-print fixed bottom-[76px] inset-x-3.5 sm:inset-x-auto sm:right-6 sm:bottom-24 sm:w-[340px] z-30">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onGoToCart();
            }}
            className="w-full min-h-[52px] bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] text-white rounded-[16px] px-4 py-2.5 shadow-[0_10px_24px_rgba(83,177,117,0.38)] flex items-center justify-between gap-3 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="bg-white/20 text-white text-xs font-extrabold px-2.5 py-1 rounded-full shrink-0 tabular-nums">
                {totalCount} item
              </span>
              <span className="text-base font-extrabold tabular-nums truncate">
                {formatRupiah(totalPrice)}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold shrink-0">
              Bayar
              <ArrowRight className="w-4 h-4" strokeWidth={2.6} />
            </span>
          </button>
        </div>
      )}

      {/* BottomSheet Input Berat (Kg) dengan Sticky Footer */}
      <BottomSheet
        open={Boolean(kgTarget)}
        onClose={() => setKgTarget(null)}
        title={kgTarget ? `Berat ${kgTarget.nama} (Kg)` : ''}
        subtitle="Pilih cepat atau ketik berat belanjaan"
        footer={
          <button
            type="submit"
            form="kg-sheet-form"
            className="w-full h-[52px] bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] text-white font-bold text-base rounded-[16px] shadow transition"
          >
            Masukkan ke Keranjang
          </button>
        }
      >
        <form id="kg-sheet-form" onSubmit={confirmKgAdd} className="space-y-3.5">
          <div className="grid grid-cols-4 gap-2">
            {['0.25', '0.5', '1', '2'].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => {
                  hapticTap();
                  setKgInput(w);
                }}
                className={`min-h-[42px] rounded-[12px] font-bold text-sm border transition ${
                  kgInput === w
                    ? 'bg-[#53B175] text-white border-[#53B175]'
                    : 'bg-[#F2F3F2] text-[#181725] border-transparent'
                }`}
              >
                {w} kg
              </button>
            ))}
          </div>

          <input
            type="number"
            inputMode="decimal"
            step="0.05"
            min="0.05"
            required
            value={kgInput}
            onChange={(e) => setKgInput(e.target.value)}
            className="w-full px-4 py-3 text-xl font-extrabold text-center text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none"
          />
        </form>
      </BottomSheet>
    </div>
  );
}
