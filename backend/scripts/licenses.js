#!/usr/bin/env node
/**
 * CLI Admin Kode Lisensi MyKasir (langsung ke database Supabase via Prisma)
 *
 * Pemakaian:
 *   npm run license:generate -- 20            (buat 20 kode baru siap paste ke Lynk.id)
 *   npm run license:list                      (lihat status & daftar kode)
 *   npm run license:reset -- MK-XXXX-XXXX     (reset kode jika pembeli ganti HP)
 *   npm run license:revoke -- MK-XXXX-XXXX    (nonaktifkan kode)
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({
  datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL,
});
const { generateLicenseCode, normalizeCode } = require('../src/controllers/licenseController');

async function main() {
  const [, , cmd, arg1, arg2] = process.argv;

  if (cmd === 'generate') {
    const count = Math.min(100, Math.max(1, parseInt(arg1, 10) || 10));
    const prefix = arg2 || 'MK';
    const codes = [];
    const seen = new Set();
    while (codes.length < count) {
      const c = generateLicenseCode(prefix);
      if (!seen.has(c)) {
        seen.add(c);
        codes.push(c);
      }
    }

    await prisma.license.createMany({
      data: codes.map((code) => ({ code, status: 'UNUSED' })),
      skipDuplicates: true,
    });

    console.log(`\nBerhasil membuat ${codes.length} kode lisensi baru (siap tempel ke Lynk.id):\n`);
    for (const c of codes) console.log(c);
    console.log('');
    return;
  }

  if (cmd === 'list') {
    const [licenses, grouped] = await Promise.all([
      prisma.license.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
      prisma.license.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);

    const stats = { UNUSED: 0, ACTIVATED: 0, REVOKED: 0 };
    for (const g of grouped) stats[g.status] = g._count._all;

    console.log(
      `\nRingkasan Lisensi: UNUSED=${stats.UNUSED} | ACTIVATED=${stats.ACTIVATED} | REVOKED=${stats.REVOKED}\n`
    );
    for (const l of licenses) {
      const info = l.activatedAt ? ` | aktif: ${l.activatedAt.toISOString().slice(0, 10)} (${l.deviceName || l.deviceId})` : '';
      console.log(`${l.code}  [${l.status}]${info}`);
    }
    console.log('');
    return;
  }

  if (cmd === 'reset') {
    const code = normalizeCode(arg1);
    if (!code) throw new Error('Masukkan kode lisensi. Contoh: npm run license:reset -- MK-XXXX-XXXX');
    await prisma.license.update({
      where: { code },
      data: { status: 'UNUSED', deviceId: null, deviceName: null, activatedAt: null },
    });
    console.log(`Kode ${code} berhasil di-reset ke UNUSED (siap dipakai di HP baru).`);
    return;
  }

  if (cmd === 'revoke') {
    const code = normalizeCode(arg1);
    if (!code) throw new Error('Masukkan kode lisensi. Contoh: npm run license:revoke -- MK-XXXX-XXXX');
    await prisma.license.update({
      where: { code },
      data: { status: 'REVOKED' },
    });
    console.log(`Kode ${code} berhasil dinonaktifkan (REVOKED).`);
    return;
  }

  console.log('Perintah yang tersedia: generate [jumlah], list, reset <KODE>, revoke <KODE>');
}

main()
  .catch((err) => {
    console.error('Error:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
