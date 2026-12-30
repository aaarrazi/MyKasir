const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const env = require('../config/env');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function randomChunk(len) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

function generateLicenseCode(prefix = 'MK') {
  const cleanPrefix = String(prefix || 'MK')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'MK';
  return `${cleanPrefix}-${randomChunk(4)}-${randomChunk(4)}`;
}

function signLicenseToken(payload) {
  return jwt.sign(
    {
      type: 'mykasir-license',
      code: payload.code,
      deviceId: payload.deviceId,
      activatedAt: payload.activatedAt,
    },
    env.jwtSecret
  );
}

function requireAdminSecret(req, res) {
  if (!env.adminSecret) {
    res.status(503).json({ error: 'ADMIN_SECRET belum dikonfigurasi di server.' });
    return false;
  }
  const provided = req.headers['x-admin-secret'];
  if (!provided || provided !== env.adminSecret) {
    res.status(401).json({ error: 'Akses admin ditolak.' });
    return false;
  }
  return true;
}

/**
 * POST /api/licenses/activate (Publik — dipanggil 1x oleh APK pembeli)
 */
async function activate(req, res, next) {
  try {
    const code = normalizeCode(req.body.code);
    const deviceId = String(req.body.deviceId || '').trim();
    const deviceName = req.body.deviceName ? String(req.body.deviceName).trim().slice(0, 150) : null;

    const license = await prisma.license.findUnique({ where: { code } });
    if (!license) {
      return res.status(404).json({
        error: 'Kode lisensi tidak valid. Periksa kembali kode dari pembelian Anda.',
      });
    }

    if (license.status === 'REVOKED') {
      return res.status(403).json({
        error: 'Kode lisensi ini telah dinonaktifkan. Hubungi admin MyKasir.',
      });
    }

    if (license.status === 'ACTIVATED') {
      if (license.deviceId === deviceId) {
        const activatedAt = (license.activatedAt || new Date()).toISOString();
        const token = signLicenseToken({ code: license.code, deviceId, activatedAt });
        return res.json({
          activated: true,
          license: { code: license.code, deviceId, activatedAt, token },
        });
      }
      return res.status(409).json({
        error: 'Kode lisensi ini sudah dipakai di perangkat lain.',
      });
    }

    const now = new Date();
    const claimed = await prisma.license.updateMany({
      where: { id: license.id, status: 'UNUSED' },
      data: {
        status: 'ACTIVATED',
        deviceId,
        deviceName,
        activatedAt: now,
      },
    });

    if (claimed.count === 0) {
      return res.status(409).json({
        error: 'Kode lisensi ini baru saja dipakai di perangkat lain.',
      });
    }

    const activatedAt = now.toISOString();
    const token = signLicenseToken({ code: license.code, deviceId, activatedAt });
    return res.json({
      activated: true,
      license: { code: license.code, deviceId, activatedAt, token },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/licenses/generate (Admin)
 */
async function generate(req, res, next) {
  if (!requireAdminSecret(req, res)) return;
  try {
    const count = req.body.count || 10;
    const prefix = req.body.prefix || 'MK';
    const buyerNote = req.body.buyerNote ? req.body.buyerNote.trim() : null;

    const codes = [];
    const seen = new Set();
    while (codes.length < count) {
      const candidate = generateLicenseCode(prefix);
      if (!seen.has(candidate)) {
        seen.add(candidate);
        codes.push(candidate);
      }
    }

    await prisma.license.createMany({
      data: codes.map((code) => ({ code, status: 'UNUSED', buyerNote })),
      skipDuplicates: true,
    });

    return res.status(201).json({ count: codes.length, codes });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/licenses (Admin)
 */
async function list(req, res, next) {
  if (!requireAdminSecret(req, res)) return;
  try {
    const statusFilter = req.query.status ? String(req.query.status).toUpperCase() : undefined;
    const where =
      statusFilter && ['UNUSED', 'ACTIVATED', 'REVOKED'].includes(statusFilter)
        ? { status: statusFilter }
        : {};

    const [licenses, grouped] = await Promise.all([
      prisma.license.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 }),
      prisma.license.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);

    const stats = { total: 0, unused: 0, activated: 0, revoked: 0 };
    for (const g of grouped) {
      stats.total += g._count._all;
      stats[g.status.toLowerCase()] = g._count._all;
    }

    return res.json({ stats, licenses });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/licenses/reset (Admin — untuk pembeli yang ganti HP)
 */
async function reset(req, res, next) {
  if (!requireAdminSecret(req, res)) return;
  try {
    const code = normalizeCode(req.body.code);
    const updated = await prisma.license.update({
      where: { code },
      data: { status: 'UNUSED', deviceId: null, deviceName: null, activatedAt: null },
    });
    return res.json({ reset: true, license: updated });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/licenses/revoke (Admin)
 */
async function revoke(req, res, next) {
  if (!requireAdminSecret(req, res)) return;
  try {
    const code = normalizeCode(req.body.code);
    const updated = await prisma.license.update({
      where: { code },
      data: { status: 'REVOKED' },
    });
    return res.json({ revoked: true, license: updated });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  normalizeCode,
  generateLicenseCode,
  activate,
  generate,
  list,
  reset,
  revoke,
};
