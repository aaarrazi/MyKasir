import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatRupiah, formatTanggal } from './format';

function safeSlug(text) {
  return String(text || 'mykasir')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function summarizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) return '-';
  return items.map((i) => `${i.qty} ${i.satuan || 'pcs'} ${i.nama}`).join(', ');
}

function computeStats(orders) {
  let totalOmzet = 0;
  let cashTotal = 0;
  let cashCount = 0;
  let qrisTotal = 0;
  let qrisCount = 0;

  for (const o of orders) {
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

  return {
    totalOmzet,
    totalCount: orders.length,
    cashTotal,
    cashCount,
    qrisTotal,
    qrisCount,
  };
}

/**
 * Ekspor Laporan Rekap Penjualan ke file PDF (siap cetak / bagikan).
 */
export function exportSalesPdf({ shopName, periodLabel, orders }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const stats = computeStats(orders);
  const printedAt = formatTanggal(new Date().toISOString());

  // Kop Laporan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(24, 23, 37);
  doc.text(`LAPORAN PENJUALAN - ${String(shopName || 'MYKASIR').toUpperCase()}`, 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(110, 110, 110);
  doc.text(`Periode: ${periodLabel}`, 14, 25);
  doc.text(`Dicetak pada: ${printedAt}`, 14, 30);

  // Tabel Ringkasan
  autoTable(doc, {
    startY: 36,
    head: [['Ringkasan Laporan', 'Nilai']],
    body: [
      ['Total Pendapatan', formatRupiah(stats.totalOmzet)],
      ['Jumlah Transaksi', `${stats.totalCount} transaksi`],
      ['Pembayaran Tunai (Cash)', `${formatRupiah(stats.cashTotal)} (${stats.cashCount} trx)`],
      ['Pembayaran QRIS', `${formatRupiah(stats.qrisTotal)} (${stats.qrisCount} trx)`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [83, 177, 117], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 9.5, cellPadding: 3 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 65 } },
  });

  // Tabel Detail Transaksi
  const rows = orders.map((order, idx) => {
    const isCash = String(order.metode || '').toUpperCase() === 'CASH';
    return [
      String(idx + 1),
      `#${order.id}`,
      formatTanggal(order.tanggal),
      summarizeItems(order.items),
      isCash ? 'TUNAI' : 'QRIS',
      formatRupiah(order.total),
    ];
  });

  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || 74) + 8,
    head: [['No', 'ID', 'Tanggal & Waktu', 'Daftar Barang', 'Metode', 'Total']],
    body: rows.length > 0 ? rows : [['-', '-', '-', 'Belum ada transaksi pada periode ini', '-', 'Rp 0']],
    theme: 'striped',
    headStyles: { fillColor: [24, 23, 37], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 2.5, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 14 },
      2: { cellWidth: 34 },
      3: { cellWidth: 'auto' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
    },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`rekap-${safeSlug(shopName)}-${safeSlug(periodLabel)}-${stamp}.pdf`);
}

/**
 * Ekspor Laporan Rekap Penjualan ke file Excel (.xlsx) dengan 2 sheet:
 * 1) Ringkasan
 * 2) Detail Transaksi
 */
export function exportSalesExcel({ shopName, periodLabel, orders }) {
  const stats = computeStats(orders);
  const printedAt = formatTanggal(new Date().toISOString());

  const summaryRows = [
    { Keterangan: 'Nama Toko', Nilai: shopName || 'MyKasir' },
    { Keterangan: 'Periode Rekap', Nilai: periodLabel },
    { Keterangan: 'Tanggal Ekspor', Nilai: printedAt },
    { Keterangan: 'Total Pendapatan (Rp)', Nilai: stats.totalOmzet },
    { Keterangan: 'Total Transaksi', Nilai: stats.totalCount },
    { Keterangan: 'Total Tunai / Cash (Rp)', Nilai: stats.cashTotal },
    { Keterangan: 'Jumlah Transaksi Tunai', Nilai: stats.cashCount },
    { Keterangan: 'Total QRIS (Rp)', Nilai: stats.qrisTotal },
    { Keterangan: 'Jumlah Transaksi QRIS', Nilai: stats.qrisCount },
  ];

  const detailRows = orders.map((order, idx) => {
    const isCash = String(order.metode || '').toUpperCase() === 'CASH';
    return {
      No: idx + 1,
      'No. Transaksi': `#${order.id}`,
      'Tanggal & Waktu': formatTanggal(order.tanggal),
      'Daftar Barang': summarizeItems(order.items),
      Metode: isCash ? 'TUNAI' : 'QRIS',
      'Total (Rp)': Number(order.total) || 0,
      'Bayar (Rp)': Number(order.bayar ?? order.total) || 0,
      'Kembalian (Rp)': Number(order.kembali) || 0,
    };
  });

  const wb = XLSX.utils.book_new();
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 28 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

  const wsDetail = XLSX.utils.json_to_sheet(
    detailRows.length > 0
      ? detailRows
      : [
          {
            No: '-',
            'No. Transaksi': '-',
            'Tanggal & Waktu': '-',
            'Daftar Barang': 'Belum ada transaksi',
            Metode: '-',
            'Total (Rp)': 0,
            'Bayar (Rp)': 0,
            'Kembalian (Rp)': 0,
          },
        ]
  );
  wsDetail['!cols'] = [
    { wch: 6 },
    { wch: 15 },
    { wch: 22 },
    { wch: 44 },
    { wch: 12 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail Transaksi');

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `rekap-${safeSlug(shopName)}-${safeSlug(periodLabel)}-${stamp}.xlsx`);
}
