import { useState, useEffect } from 'react';
import { Search, ShoppingCart, Plus, Loader2 } from 'lucide-react';
import BackBar from '../components/BackBar';
import BottomSheet from '../components/BottomSheet';
import { api } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { hapticTap } from '../lib/haptics';

export default function PosPage({
  shop,
  cart,
  onAddItem,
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
    <div className="pb-28">
      <BackBar
        title="Kasir — Pilih Barang"
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onGoToCart();
            }}
            className="inline-flex items-center gap-1.5 bg-[#53B175] hover:bg-[#489E67] active:scale-95 text-white font-bold text-xs sm:text-sm px-3.5 py-2 rounded-full shadow-[0_6px_14px_rgba(83,177,117,0.28)] transition"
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
        <div className="mb-4 p-4 rounded-[15px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
          {error}
        </div>
      )}

      {/* Search Bar */}
      <div className="relative mb-4">
        <Search className="w-5 h-5 text-[#181725]/70 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari barang di toko..."
          className="w-full h-[50px] pl-12 pr-4 text-base font-semibold text-[#181725] bg-[#F2F3F2] rounded-[15px] focus:outline-none focus:ring-2 focus:ring-[#53B175]/40 placeholder:text-[#7C7C7C]"
        />
      </div>

      {/* Grid Produk Bersih Tanpa Tertimpa Panel Keranjang */}
      {loading ? (
        <div className="bg-white rounded-[18px] border border-[#E2E2E2] py-14 text-center text-[#7C7C7C]">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-[#53B175]" />
          Memuat barang toko...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-[18px] border border-dashed border-[#E2E2E2] py-14 text-center text-[#7C7C7C]">
          <p className="font-bold text-[#181725]">Barang tidak ditemukan.</p>
          <p className="text-sm mt-1">
            Tambahkan barang di menu &ldquo;Barang&rdquo; pada navigasi bawah.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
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
                className={`bg-white rounded-[18px] border p-2.5 sm:p-3.5 flex flex-col justify-between gap-2 cursor-pointer active:scale-[0.97] transition shadow-[0_4px_14px_rgba(24,23,37,0.03)] ${
                  inCart
                    ? 'border-[#53B175] ring-1 ring-[#53B175]/30'
                    : 'border-[#E2E2E2] hover:border-[#53B175]'
                }`}
              >
                <div>
                  <div className="relative aspect-[4/3] w-full rounded-[13px] bg-[#FCFCFC] overflow-hidden mb-2">
                    <img
                      src={item.gambar || '/placeholder.svg'}
                      alt={item.nama}
                      onError={(e) => {
                        e.currentTarget.src = '/placeholder.svg';
                      }}
                      className="w-full h-full object-cover"
                    />
                    {inCart && (
                      <span className="absolute top-1.5 right-1.5 bg-[#53B175] text-white text-[11px] font-extrabold px-2 py-0.5 rounded-full shadow">
                        {inCart.qty}
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-[#181725] text-[14px] sm:text-[15px] leading-snug line-clamp-2">
                    {item.nama}
                  </div>
                  <div className="text-[12px] font-medium text-[#7C7C7C] mt-0.5">
                    1 {item.satuan}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-1">
                  <span className="font-extrabold text-[#181725] text-[14px] sm:text-[16px] leading-tight tabular-nums truncate">
                    {formatRupiah(item.harga)}
                  </span>
                  <span className="w-10 h-10 sm:w-[42px] sm:h-[42px] rounded-[13px] sm:rounded-[15px] bg-[#53B175] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(83,177,117,0.28)]">
                    <Plus className="w-5 h-5" strokeWidth={2.8} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* BottomSheet Input Berat (Kg) */}
      <BottomSheet
        open={Boolean(kgTarget)}
        onClose={() => setKgTarget(null)}
        title={kgTarget ? `Berat ${kgTarget.nama} (Kg)` : ''}
        subtitle="Pilih cepat atau ketik berat belanjaan"
      >
        <form onSubmit={confirmKgAdd} className="space-y-4 pb-2">
          <div className="grid grid-cols-4 gap-2">
            {['0.25', '0.5', '1', '2'].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => {
                  hapticTap();
                  setKgInput(w);
                }}
                className={`py-3 rounded-[14px] font-bold text-sm border transition ${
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
            step="0.05"
            min="0.05"
            required
            autoFocus
            value={kgInput}
            onChange={(e) => setKgInput(e.target.value)}
            className="w-full px-4 py-3.5 text-xl font-extrabold text-center text-[#181725] bg-[#F2F3F2] rounded-[15px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none"
          />

          <button
            type="submit"
            className="w-full h-[56px] bg-[#53B175] hover:bg-[#489E67] text-white font-bold text-base rounded-[19px] shadow"
          >
            Masukkan ke Keranjang
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
