import { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Plus,
  Minus,
  Banknote,
  QrCode,
  X,
  ShoppingBag,
} from 'lucide-react';
import BackBar from '../components/BackBar';
import ReceiptModal from '../components/ReceiptModal';
import { api } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { hapticTap, hapticSuccess } from '../lib/haptics';

const QUICK_CASH = [
  { value: 10000, label: '10rb' },
  { value: 20000, label: '20rb' },
  { value: 50000, label: '50rb' },
  { value: 100000, label: '100rb' },
  { value: 200000, label: '200rb' },
  { value: 500000, label: '500rb' },
];

export default function CartPage({
  shop,
  cart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onCartCompleted,
  onGoToPos,
  onBack,
  showToast,
  askConfirm,
}) {
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [cashPaid, setCashPaid] = useState('');
  const [qrisUrl, setQrisUrl] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadQris() {
      try {
        const data = await api.getQris(shop.id);
        if (mounted) setQrisUrl(data?.url || null);
      } catch {
        // Abaikan jika gagal memuat QRIS
      }
    }
    loadQris();
    return () => {
      mounted = false;
    };
  }, [shop.id]);

  const total = cart.reduce((sum, c) => sum + Math.round(c.harga * c.qty), 0);
  const totalCount = cart.reduce((sum, c) => sum + (c.satuan === 'kg' ? 1 : c.qty), 0);
  const paidNum = parseInt(cashPaid, 10) || 0;
  const change = paidNum - total;

  function handleClear() {
    if (cart.length === 0) return;
    askConfirm({
      title: 'Kosongkan Keranjang?',
      message: 'Semua barang yang ada di keranjang belanja akan dihapus.',
      confirmLabel: 'Ya, Kosongkan',
      danger: true,
      onConfirm: () => {
        onClearCart();
        setCashPaid('');
        showToast('Keranjang dikosongkan.', 'info');
      },
    });
  }

  async function handleCheckout() {
    if (cart.length === 0) {
      showToast('Keranjang masih kosong!', 'error');
      return;
    }

    let finalPaid = total;
    let finalChange = 0;

    if (paymentMethod === 'CASH') {
      if (paidNum < total) {
        showToast(`Uang kurang ${formatRupiah(total - paidNum)}`, 'error');
        return;
      }
      finalPaid = paidNum;
      finalChange = paidNum - total;
    }

    setSubmitting(true);
    try {
      const orderItems = cart.map(({ id, nama, harga, qty, satuan }) => ({
        id,
        nama,
        harga,
        qty,
        satuan,
      }));

      const created = await api.createOrder({
        shopId: shop.id,
        items: orderItems,
        total,
        metode: paymentMethod,
        bayar: finalPaid,
        kembali: finalChange,
      });

      hapticSuccess();
      setReceipt({
        id: created.id,
        shopName: shop.name,
        tanggal: created.tanggal,
        items: orderItems,
        total,
        metode: paymentMethod,
        bayar: finalPaid,
        kembali: finalChange,
      });

      onCartCompleted();
      setCashPaid('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={cart.length > 0 ? 'pb-44 lg:pb-24' : 'pb-24'}>
      <BackBar
        title={`Keranjang (${totalCount})`}
        onBack={onBack}
        rightSlot={
          cart.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              className="min-h-[40px] text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 active:scale-95 px-3.5 rounded-full transition"
            >
              Kosongkan
            </button>
          ) : null
        }
      />

      {cart.length === 0 ? (
        <div className="bg-white rounded-[22px] border border-[#E2E2E2] py-14 px-6 text-center shadow-[0_6px_18px_rgba(24,23,37,0.03)]">
          <div className="w-16 h-16 rounded-[20px] bg-[#F2F3F2] text-[#7C7C7C] flex items-center justify-center mx-auto mb-3">
            <ShoppingCart className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-[#181725]">Keranjang Masih Kosong</h3>
          <p className="text-sm font-medium text-[#7C7C7C] mt-1 mb-5">
            Pilih barang belanjaan pembeli terlebih dahulu di menu Kasir.
          </p>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onGoToPos();
            }}
            className="inline-flex items-center justify-center gap-2 bg-[#53B175] hover:bg-[#489E67] active:scale-95 text-white font-bold text-base px-6 py-3.5 rounded-[18px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] transition"
          >
            <ShoppingBag className="w-5 h-5" />
            Buka Menu Kasir
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
          {/* Kolom Kiri: Daftar Item Keranjang (Ringkas di HP) */}
          <div className="lg:col-span-7 bg-white rounded-[18px] sm:rounded-[22px] border border-[#E2E2E2] shadow-[0_4px_14px_rgba(24,23,37,0.03)] p-3.5 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#E2E2E2] pb-2.5 mb-1">
              <h3 className="text-[15px] sm:text-[16px] font-extrabold text-[#181725]">
                Daftar Belanjaan
              </h3>
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onGoToPos();
                }}
                className="text-xs font-bold text-[#53B175] hover:underline"
              >
                + Tambah Barang
              </button>
            </div>

            <div className="divide-y divide-[#E2E2E2]">
              {cart.map((c, index) => (
                <div key={`${c.id}-${index}`} className="py-2.5 last:pb-0.5">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={c.gambar || '/placeholder.svg'}
                      alt={c.nama}
                      onError={(e) => {
                        e.currentTarget.src = '/placeholder.svg';
                      }}
                      className="w-11 h-11 sm:w-13 sm:h-13 rounded-[11px] object-cover border border-[#E2E2E2] bg-[#FCFCFC] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-[#181725] text-[14px] sm:text-[15px] leading-tight truncate">
                          {c.nama}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(index)}
                          aria-label="Hapus item"
                          className="w-7 h-7 flex items-center justify-center -mr-1 text-[#7C7C7C] hover:text-rose-600 rounded-full transition shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(index, -1)}
                            aria-label="Kurangi"
                            className="w-8 h-8 rounded-[10px] border border-[#E2E2E2] bg-white active:scale-95 text-[#7C7C7C] flex items-center justify-center transition"
                          >
                            <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </button>
                          <span className="font-bold text-[13px] sm:text-[14px] text-[#181725] min-w-[36px] text-center tabular-nums">
                            {c.qty}
                            {c.satuan === 'kg' ? 'kg' : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(index, 1)}
                            aria-label="Tambah"
                            className="w-8 h-8 rounded-[10px] border border-[#E2E2E2] bg-white active:scale-95 text-[#53B175] flex items-center justify-center transition"
                          >
                            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </button>
                        </div>
                        <div className="text-right min-w-0">
                          <div className="font-extrabold text-[#181725] text-[14px] sm:text-[15px] tabular-nums whitespace-nowrap">
                            {formatRupiah(Math.round(c.harga * c.qty))}
                          </div>
                          <div className="text-[11px] font-medium text-[#7C7C7C] tabular-nums">
                            {formatRupiah(c.harga)}/{c.satuan}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Kolom Kanan: Pembayaran & Selesaikan Transaksi */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 bg-white rounded-[18px] sm:rounded-[22px] border border-[#E2E2E2] shadow-[0_4px_14px_rgba(24,23,37,0.03)] p-3.5 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#E2E2E2] pb-2.5">
              <span className="text-sm font-bold text-[#7C7C7C]">Total Belanja</span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#53B175] tabular-nums">
                {formatRupiah(total)}
              </span>
            </div>

            {/* Metode Pembayaran */}
            <div>
              <label className="block text-xs font-bold text-[#7C7C7C] uppercase tracking-wide mb-2">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setPaymentMethod('CASH');
                  }}
                  className={`inline-flex items-center justify-center gap-2 py-3 rounded-[14px] font-bold text-sm border transition ${
                    paymentMethod === 'CASH'
                      ? 'bg-[#53B175]/12 text-[#181725] border-[#53B175]'
                      : 'bg-[#F2F3F2] text-[#7C7C7C] border-transparent'
                  }`}
                >
                  <Banknote
                    className={`w-4 h-4 ${paymentMethod === 'CASH' ? 'text-[#53B175]' : ''}`}
                  />
                  Tunai (Cash)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setPaymentMethod('QRIS');
                  }}
                  className={`inline-flex items-center justify-center gap-2 py-3 rounded-[14px] font-bold text-sm border transition ${
                    paymentMethod === 'QRIS'
                      ? 'bg-[#53B175]/12 text-[#181725] border-[#53B175]'
                      : 'bg-[#F2F3F2] text-[#7C7C7C] border-transparent'
                  }`}
                >
                  <QrCode
                    className={`w-4 h-4 ${paymentMethod === 'QRIS' ? 'text-[#53B175]' : ''}`}
                  />
                  QRIS (Scan)
                </button>
              </div>
            </div>

            {/* Area Tunai / QRIS */}
            {paymentMethod === 'CASH' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#7C7C7C] mb-1.5">
                    Pilih Cepat Uang Pembeli:
                  </label>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setCashPaid(String(total));
                      }}
                      className="shrink-0 min-h-[38px] px-3.5 rounded-full bg-[#53B175]/15 border border-[#53B175]/50 text-[#2E7D4B] font-extrabold text-xs active:scale-95 transition"
                    >
                      Uang Pas
                    </button>
                    {QUICK_CASH.map((nom) => (
                      <button
                        key={nom.value}
                        type="button"
                        onClick={() => {
                          hapticTap();
                          setCashPaid(String(nom.value));
                        }}
                        className="shrink-0 min-h-[38px] px-3.5 rounded-full bg-[#F2F3F2] hover:bg-[#E2E2E2] text-[#181725] font-bold text-xs active:scale-95 transition"
                      >
                        {nom.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#7C7C7C] mb-1">
                    Uang Diterima (Rp)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={cashPaid}
                    onChange={(e) => setCashPaid(e.target.value)}
                    placeholder="Contoh: 50000"
                    className="w-full px-4 py-3 text-base font-extrabold text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none tabular-nums transition"
                  />
                </div>

                <div
                  className={`rounded-[15px] px-4 py-3 border flex items-center justify-between ${
                    change >= 0 && total > 0
                      ? 'bg-[#53B175]/10 border-[#53B175]/40 text-[#181725]'
                      : 'bg-[#F2F3F2] border-transparent text-[#7C7C7C]'
                  }`}
                >
                  <span className="text-sm font-bold">Kembalian:</span>
                  <span className="text-base font-extrabold text-[#181725] tabular-nums">
                    {change >= 0 ? formatRupiah(change) : `Kurang ${formatRupiah(Math.abs(change))}`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center p-4 rounded-[18px] bg-[#FCFCFC] border border-[#E2E2E2]">
                {qrisUrl ? (
                  <>
                    <p className="font-bold text-sm text-[#181725] mb-2">
                      Minta Pembeli Scan Kode QR di Bawah:
                    </p>
                    <img
                      src={qrisUrl}
                      alt="QRIS Toko"
                      className="max-h-56 mx-auto rounded-[14px] border border-[#E2E2E2] bg-white p-2 object-contain"
                    />
                  </>
                ) : (
                  <p className="text-rose-600 font-bold text-sm">
                    Toko ini belum mengatur gambar QRIS. Atur di menu Pengaturan QRIS (Menu Utama).
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={submitting || cart.length === 0}
              onClick={handleCheckout}
              className="hidden lg:flex w-full h-[60px] bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-50 text-white font-bold text-[16px] px-5 rounded-[19px] shadow-[0_10px_24px_rgba(83,177,117,0.3)] items-center justify-between gap-2 transition"
            >
              <span>{submitting ? 'Menyimpan...' : 'Selesaikan Transaksi'}</span>
              <span className="bg-[#489E67] text-white text-sm font-extrabold px-3 py-1 rounded-[8px] tabular-nums shrink-0">
                {formatRupiah(total)}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Sticky Checkout Bar khusus Mobile (selalu terlihat di atas BottomNav) */}
      {cart.length > 0 && (
        <div className="no-print lg:hidden fixed bottom-[66px] inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E2E2] px-3.5 py-2.5 shadow-[0_-6px_20px_rgba(24,23,37,0.08)]">
          <button
            type="button"
            disabled={submitting || cart.length === 0}
            onClick={handleCheckout}
            className="w-full h-[50px] bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-50 text-white font-bold text-[15px] px-4 rounded-[15px] shadow-[0_8px_20px_rgba(83,177,117,0.32)] flex items-center justify-between gap-2 transition"
          >
            <span>{submitting ? 'Menyimpan...' : 'Selesaikan Transaksi'}</span>
            <span className="bg-white/20 text-white text-sm font-extrabold px-3 py-1 rounded-[10px] tabular-nums shrink-0">
              {formatRupiah(total)}
            </span>
          </button>
        </div>
      )}

      <ReceiptModal
        receipt={receipt}
        onClose={() => setReceipt(null)}
        onNewTransaction={() => {
          setReceipt(null);
          onGoToPos();
        }}
      />
    </div>
  );
}
