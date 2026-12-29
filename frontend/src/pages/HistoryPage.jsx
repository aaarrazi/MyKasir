import { useState, useEffect, useMemo } from 'react';
import {
  Printer,
  Loader2,
  ReceiptText,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileSpreadsheet,
  Banknote,
  QrCode,
} from 'lucide-react';
import BackBar from '../components/BackBar';
import ReceiptModal from '../components/ReceiptModal';
import { api } from '../lib/api';
import { formatRupiah, formatTanggal } from '../lib/format';
import { hapticTap } from '../lib/haptics';

const PERIODS = [
  { id: 'day', label: 'Hari' },
  { id: 'week', label: 'Minggu' },
  { id: 'month', label: 'Bulan' },
  { id: 'year', label: 'Tahun' },
  { id: 'lifetime', label: 'Lifetime' },
];

function getPeriodRange(period, offset) {
  if (period === 'lifetime') {
    return { start: null, end: null, label: 'Semua Waktu (Lifetime)' };
  }

  const now = new Date();

  if (period === 'day') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 23, 59, 59, 999);
    const label = start.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return { start, end, label };
  }

  if (period === 'week') {
    // Senin - Minggu
    const dayOfWeek = now.getDay(); // 0 = Minggu, 1 = Senin, ...
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const start = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + diffToMonday + offset * 7,
      0,
      0,
      0,
      0
    );
    const end = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + 6,
      23,
      59,
      59,
      999
    );
    const startFmt = start.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: start.getMonth() === end.getMonth() ? undefined : 'short',
    });
    const endFmt = end.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return { start, end, label: `${startFmt} – ${endFmt}` };
  }

  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth() + offset, 1, 0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
    const label = start.toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
    });
    return { start, end, label };
  }

  // year
  const year = now.getFullYear() + offset;
  const start = new Date(year, 0, 1, 0, 0, 0, 0);
  const end = new Date(year, 11, 31, 23, 59, 59, 999);
  return { start, end, label: String(year) };
}

export default function HistoryPage({ shop, onBack, showToast }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [period, setPeriod] = useState('day');
  const [offset, setOffset] = useState(0);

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

  const range = useMemo(() => getPeriodRange(period, offset), [period, offset]);

  const filteredOrders = useMemo(() => {
    if (!range.start || !range.end) return orders;
    const startMs = range.start.getTime();
    const endMs = range.end.getTime();
    return orders.filter((o) => {
      const t = new Date(o.tanggal).getTime();
      return !Number.isNaN(t) && t >= startMs && t <= endMs;
    });
  }, [orders, range]);

  const stats = useMemo(() => {
    let totalOmzet = 0;
    let cashTotal = 0;
    let cashCount = 0;
    let qrisTotal = 0;
    let qrisCount = 0;

    for (const o of filteredOrders) {
      const amount = Number(o.total) || 0;
      totalOmzet += amount;
      if (String(o.metode || '').toUpperCase() === 'CASH') {
        cashTotal += amount;
        cashCount += 1;
      } else {
        qrisTotal += amount;
        qrisCount += 1;
      }
    }

    return { totalOmzet, cashTotal, cashCount, qrisTotal, qrisCount };
  }, [filteredOrders]);

  function handleChangePeriod(nextPeriod) {
    hapticTap();
    setPeriod(nextPeriod);
    setOffset(0);
  }

  async function handleExportPdf() {
    hapticTap();
    if (filteredOrders.length === 0) {
      showToast?.('Tidak ada transaksi pada periode ini untuk diekspor.', 'info');
      return;
    }
    try {
      const { exportSalesPdf } = await import('../lib/exportReport');
      exportSalesPdf({
        shopName: shop.name,
        periodLabel: range.label,
        orders: filteredOrders,
      });
      showToast?.('Laporan PDF berhasil diunduh!');
    } catch {
      showToast?.('Gagal membuat file PDF.', 'error');
    }
  }

  async function handleExportExcel() {
    hapticTap();
    if (filteredOrders.length === 0) {
      showToast?.('Tidak ada transaksi pada periode ini untuk diekspor.', 'info');
      return;
    }
    try {
      const { exportSalesExcel } = await import('../lib/exportReport');
      exportSalesExcel({
        shopName: shop.name,
        periodLabel: range.label,
        orders: filteredOrders,
      });
      showToast?.('Laporan Excel (.xlsx) berhasil diunduh!');
    } catch {
      showToast?.('Gagal membuat file Excel.', 'error');
    }
  }

  return (
    <div className="space-y-3.5 sm:space-y-5 pb-24">
      <BackBar title="Rekap & Riwayat Penjualan" onBack={onBack} />

      {/* Tab Periode: Hari / Minggu / Bulan / Tahun / Lifetime */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
        {PERIODS.map((p) => {
          const active = period === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleChangePeriod(p.id)}
              className={`shrink-0 min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-bold border active:scale-95 transition ${
                active
                  ? 'bg-[#53B175] text-white border-[#53B175] shadow-[0_4px_12px_rgba(83,177,117,0.28)]'
                  : 'bg-white text-[#181725] border-[#E2E2E2] hover:border-[#53B175]/60'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Navigasi Periode (< tanggal >) */}
      <div className="flex items-center justify-between gap-2 bg-white border border-[#E2E2E2] rounded-[15px] px-2 py-1.5 shadow-[0_2px_8px_rgba(24,23,37,0.03)]">
        {period !== 'lifetime' ? (
          <button
            type="button"
            onClick={() => {
              hapticTap();
              setOffset((v) => v - 1);
            }}
            aria-label="Periode sebelumnya"
            className="w-10 h-10 rounded-[12px] bg-[#F2F3F2] hover:bg-[#E2E2E2] active:scale-95 text-[#181725] flex items-center justify-center shrink-0 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-10 h-10 shrink-0" />
        )}

        <div className="text-center min-w-0 px-1">
          <div className="text-[13px] sm:text-sm font-extrabold text-[#181725] truncate">
            {range.label}
          </div>
          {period !== 'lifetime' && offset === 0 && (
            <div className="text-[10px] font-bold text-[#53B175] uppercase tracking-wide">
              Periode Saat Ini
            </div>
          )}
        </div>

        {period !== 'lifetime' ? (
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => {
              hapticTap();
              setOffset((v) => Math.min(0, v + 1));
            }}
            aria-label="Periode berikutnya"
            className="w-10 h-10 rounded-[12px] bg-[#F2F3F2] hover:bg-[#E2E2E2] active:scale-95 disabled:opacity-35 text-[#181725] flex items-center justify-center shrink-0 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-10 h-10 shrink-0" />
        )}
      </div>

      {/* Ringkasan Omzet (2 kolom ringkas) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <div className="bg-[#53B175]/12 border border-[#53B175]/50 rounded-[16px] sm:rounded-[18px] p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-sm font-semibold text-[#7C7C7C] leading-snug">
            Total Pendapatan
          </div>
          <div className="text-lg sm:text-3xl font-extrabold text-[#181725] mt-1 tabular-nums truncate">
            {formatRupiah(stats.totalOmzet)}
          </div>
        </div>
        <div className="bg-[#B7DFF5]/28 border border-[#8AC7EB] rounded-[16px] sm:rounded-[18px] p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-sm font-semibold text-[#7C7C7C] leading-snug">
            Jumlah Transaksi
          </div>
          <div className="text-lg sm:text-3xl font-extrabold text-[#181725] mt-1 tabular-nums">
            {filteredOrders.length}{' '}
            <span className="text-xs sm:text-lg font-bold text-[#7C7C7C]">trx</span>
          </div>
        </div>
      </div>

      {/* Rincian Tunai vs QRIS */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <div className="bg-white border border-[#E2E2E2] rounded-[14px] px-3.5 py-2.5 flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[#53B175]/12 text-[#2E7D4B] flex items-center justify-center shrink-0">
            <Banknote className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#7C7C7C]">
              Tunai ({stats.cashCount})
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-[#181725] tabular-nums truncate">
              {formatRupiah(stats.cashTotal)}
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E2E2E2] rounded-[14px] px-3.5 py-2.5 flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[#B7DFF5]/35 text-[#1E6091] flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#7C7C7C]">
              QRIS ({stats.qrisCount})
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-[#181725] tabular-nums truncate">
              {formatRupiah(stats.qrisTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* Tombol Ekspor PDF / Excel */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={handleExportPdf}
          disabled={loading}
          className="min-h-[46px] inline-flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100 active:scale-[0.98] disabled:opacity-50 text-rose-700 border border-rose-200 font-bold text-xs sm:text-sm px-3 rounded-[14px] transition"
        >
          <FileDown className="w-4 h-4 shrink-0" />
          <span>Cetak PDF</span>
        </button>
        <button
          type="button"
          onClick={handleExportExcel}
          disabled={loading}
          className="min-h-[46px] inline-flex items-center justify-center gap-2 bg-[#53B175]/12 hover:bg-[#53B175]/20 active:scale-[0.98] disabled:opacity-50 text-[#2E7D4B] border border-[#53B175]/40 font-bold text-xs sm:text-sm px-3 rounded-[14px] transition"
        >
          <FileSpreadsheet className="w-4 h-4 shrink-0" />
          <span>Export Excel</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-[15px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-[22px] border border-[#E2E2E2] shadow-[0_6px_18px_rgba(24,23,37,0.03)] p-4 sm:p-5">
        <h3 className="text-[16px] sm:text-[18px] font-bold text-[#181725] mb-3.5">
          Daftar Transaksi Selesai
        </h3>

        {loading ? (
          <div className="py-12 text-center text-[#7C7C7C]">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-[#53B175]" />
            Memuat riwayat penjualan...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-10 text-center text-[#7C7C7C]">
            <ReceiptText className="w-12 h-12 mx-auto mb-2 text-[#E2E2E2]" />
            <p className="font-bold text-[#181725]">Belum ada transaksi pada periode ini.</p>
            <p className="text-xs mt-1">
              Coba pilih periode lain atau tab &ldquo;Lifetime&rdquo;.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E2E2]">
            {filteredOrders.map((order) => {
              const itemsList = Array.isArray(order.items) ? order.items : [];
              const itemSummary = itemsList
                .map((i) => `${i.qty} ${i.satuan} ${i.nama}`)
                .join(', ');
              const isCash = String(order.metode || '').toUpperCase() === 'CASH';

              return (
                <div key={order.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2">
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
                      <span className="text-[16px] sm:text-[17px] font-extrabold text-[#181725] tabular-nums">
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
