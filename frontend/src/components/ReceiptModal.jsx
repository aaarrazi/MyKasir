import { createPortal } from 'react-dom';
import { Printer, PlusCircle, X, Check } from 'lucide-react';
import { formatRupiah, formatTanggal } from '../lib/format';
import { hapticTap } from '../lib/haptics';

export default function ReceiptModal({ receipt, onClose, onNewTransaction }) {
  if (!receipt || typeof document === 'undefined') return null;

  const isCash = String(receipt.metode || '').toUpperCase() === 'CASH';

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#181725]/55 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Struk Pembayaran"
    >
      <div className="animate-sheet-up bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl w-full sm:max-w-md max-h-[88dvh] flex flex-col overflow-hidden border-t sm:border border-[#E2E2E2]">
        {/* Drag Handle (HP) */}
        <div className="no-print sm:hidden flex justify-center pt-3">
          <div className="w-11 h-1.5 rounded-full bg-[#E2E2E2]" />
        </div>

        <div className="no-print px-6 pt-4 pb-2 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[#53B175] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(83,177,117,0.35)]">
              <Check className="w-7 h-7" strokeWidth={3} />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-[#181725]">Transaksi Berhasil!</h3>
              <p className="text-xs font-medium text-[#7C7C7C]">
                Pesanan sudah tersimpan di riwayat toko
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#F2F3F2] text-[#7C7C7C] hover:text-[#181725] transition"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[60vh] overflow-y-auto">
          <div className="receipt-print-area bg-[#FCFCFC] border border-dashed border-[#E2E2E2] rounded-[18px] p-4 font-mono text-sm text-[#181725]">
            <div className="text-center border-b border-dashed border-[#E2E2E2] pb-3 mb-3">
              <div className="text-base font-extrabold uppercase text-[#181725]">
                {receipt.shopName || 'MYKASIR'}
              </div>
              <div className="text-xs text-[#7C7C7C] mt-0.5">{formatTanggal(receipt.tanggal)}</div>
              <div className="text-xs text-[#7C7C7C]">No. Struk: #{receipt.id || '---'}</div>
            </div>

            <div className="space-y-1.5 mb-3">
              {(receipt.items || []).map((item, idx) => (
                <div key={`${item.id}-${idx}`} className="flex justify-between gap-2">
                  <span>
                    {item.qty} {item.satuan} {item.nama}
                  </span>
                  <span className="font-bold shrink-0">
                    {formatRupiah(Math.round(item.harga * item.qty))}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-[#E2E2E2] pt-3 space-y-1">
              <div className="flex justify-between text-base font-extrabold text-[#181725]">
                <span>TOTAL</span>
                <span className="text-[#53B175]">{formatRupiah(receipt.total)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#7C7C7C]">
                <span>Metode</span>
                <span className="font-bold text-[#181725]">{isCash ? 'TUNAI (CASH)' : 'QRIS'}</span>
              </div>
              {isCash && (
                <>
                  <div className="flex justify-between text-xs text-[#7C7C7C]">
                    <span>Uang Diterima</span>
                    <span className="text-[#181725]">{formatRupiah(receipt.bayar)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#181725] border-t border-dashed border-[#E2E2E2] pt-2 mt-2">
                    <span>KEMBALIAN</span>
                    <span className="text-[#53B175]">{formatRupiah(receipt.kembali)}</span>
                  </div>
                </>
              )}
            </div>

            <div className="text-center text-xs text-[#7C7C7C] border-t border-dashed border-[#E2E2E2] mt-4 pt-3">
              Terima kasih telah berbelanja!
            </div>
          </div>
        </div>

        <div className="no-print px-5 pt-2 sheet-safe-bottom flex gap-3 shrink-0 border-t border-[#E2E2E2] bg-white">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              window.print();
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-[#F2F3F2] hover:bg-[#E2E2E2] text-[#181725] font-bold text-sm sm:text-base py-3.5 rounded-[16px] transition"
          >
            <Printer className="w-5 h-5" />
            Cetak Struk
          </button>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              (onNewTransaction || onClose)();
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-[#53B175] hover:bg-[#489E67] text-white font-bold text-sm sm:text-base py-3.5 rounded-[16px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] transition"
          >
            <PlusCircle className="w-5 h-5" />
            Selesai
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
