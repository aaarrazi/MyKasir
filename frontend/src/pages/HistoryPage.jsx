import { useState, useEffect } from 'react';
import { Printer, Loader2, ReceiptText } from 'lucide-react';
import BackBar from '../components/BackBar';
import ReceiptModal from '../components/ReceiptModal';
import { api } from '../lib/api';
import { formatRupiah, formatTanggal } from '../lib/format';

export default function HistoryPage({ shop, onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeReceipt, setActiveReceipt] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await api.getOrders(shop.id);
        if (mounted) setOrders(data);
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

  const totalOmzet = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  return (
    <div className="space-y-3.5 sm:space-y-5 pb-24">
      <BackBar title="Riwayat Penjualan" onBack={onBack} />

      {/* Ringkasan Omzet (2 kolom ringkas di HP agar daftar transaksi langsung terlihat) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <div className="bg-[#53B175]/12 border border-[#53B175]/50 rounded-[16px] sm:rounded-[18px] p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-sm font-semibold text-[#7C7C7C] leading-snug">
            Total Pendapatan
          </div>
          <div className="text-lg sm:text-3xl font-extrabold text-[#181725] mt-1 tabular-nums truncate">
            {formatRupiah(totalOmzet)}
          </div>
        </div>
        <div className="bg-[#B7DFF5]/28 border border-[#8AC7EB] rounded-[16px] sm:rounded-[18px] p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-sm font-semibold text-[#7C7C7C] leading-snug">
            Jumlah Transaksi
          </div>
          <div className="text-lg sm:text-3xl font-extrabold text-[#181725] mt-1 tabular-nums">
            {orders.length} <span className="text-xs sm:text-lg font-bold text-[#7C7C7C]">trx</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-[15px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-[22px] border border-[#E2E2E2] shadow-[0_6px_18px_rgba(24,23,37,0.03)] p-5">
        <h3 className="text-[18px] font-bold text-[#181725] mb-4">Daftar Transaksi Selesai</h3>

        {loading ? (
          <div className="py-12 text-center text-[#7C7C7C]">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-[#53B175]" />
            Memuat riwayat penjualan...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-12 text-center text-[#7C7C7C]">
            <ReceiptText className="w-12 h-12 mx-auto mb-2 text-[#E2E2E2]" />
            <p className="font-bold text-[#181725]">Belum ada transaksi penjualan.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E2E2]">
            {orders.map((order) => {
              const itemsList = Array.isArray(order.items) ? order.items : [];
              const itemSummary = itemsList
                .map((i) => `${i.qty} ${i.satuan} ${i.nama}`)
                .join(', ');
              const isCash = String(order.metode || '').toUpperCase() === 'CASH';

              return (
                <div key={order.id} className="py-4 first:pt-1 last:pb-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-block bg-[#F2F3F2] text-[#181725] text-xs font-extrabold px-3 py-1 rounded-full">
                      Transaksi #{order.id}
                    </span>
                    <span className="text-xs font-semibold text-[#7C7C7C]">
                      {formatTanggal(order.tanggal)}
                    </span>
                  </div>

                  <p className="text-sm sm:text-[15px] font-semibold text-[#181725]">
                    {itemSummary || '-'}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span
                      className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                        isCash
                          ? 'bg-[#53B175]/15 text-[#2E7D4B]'
                          : 'bg-[#B7DFF5]/40 text-[#1E6091]'
                      }`}
                    >
                      {isCash ? 'TUNAI' : 'QRIS'}
                    </span>

                    <div className="flex items-center gap-3">
                      <span className="text-[17px] font-extrabold text-[#181725]">
                        {formatRupiah(order.total)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveReceipt({
                            id: order.id,
                            shopName: shop.name,
                            tanggal: order.tanggal,
                            items: itemsList,
                            total: order.total,
                            metode: order.metode,
                            bayar: order.bayar ?? order.total + (order.kembali || 0),
                            kembali: order.kembali || 0,
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] bg-[#F2F3F2] hover:bg-[#53B175] hover:text-white active:scale-95 text-[#181725] font-bold text-xs px-3.5 rounded-[12px] transition"
                      >
                        <Printer className="w-4 h-4" />
                        Struk
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
}
