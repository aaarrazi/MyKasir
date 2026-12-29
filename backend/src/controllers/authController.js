const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const env = require('../config/env');
const { verifyGoogleCredential } = require('../services/googleAuth');

const TRIAL_DAYS = 14;

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (digits.startsWith('62')) return '0' + digits.slice(2);
  return digits;
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, phone: user.phone, name: user.name, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function serializeUser(user) {
  return {
    id: user.id,
    phone: user.phone,
    email: user.email,
    name: user.name,
    role: user.role,
    hasPin: Boolean(user.pinHash),
    googleLinked: Boolean(user.googleId),
    createdAt: user.createdAt,
    subscription: user.subscription
      ? {
          plan: user.subscription.plan,
          status: user.subscription.status,
          validUntil: user.subscription.validUntil,
        }
      : null,
  };
}

function trialSubscription() {
  return {
    create: {
      plan: 'TRIAL',
      status: 'ACTIVE',
      validUntil: new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
    },
  };
}

function authResponse(res, user, status = 200, extra = {}) {
  return res.status(status).json({ token: signToken(user), user: serializeUser(user), ...extra });
}

async function register(req, res, next) {
  try {
    const phone = normalizePhone(req.body.phone);
    const { name, pin } = req.body;

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      return res.status(409).json({ error: 'Nomor HP sudah terdaftar. Silakan langsung masuk.' });
    }

    const user = await prisma.user.create({
      data: {
        phone,
        name: name.trim(),
        pinHash: await bcrypt.hash(pin, 10),
        role: 'OWNER',
        subscription: trialSubscription(),
      },
      include: { subscription: true },
    });

    return authResponse(res, user, 201);
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const phone = normalizePhone(req.body.phone);
    const user = await prisma.user.findUnique({
      where: { phone },
      include: { subscription: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Nomor HP atau PIN salah.' });
    }
    if (!user.pinHash) {
      return res.status(401).json({
        error: 'Akun ini belum punya PIN. Silakan masuk dengan Google, lalu buat PIN di menu Profil.',
      });
    }

    const valid = await bcrypt.compare(req.body.pin, user.pinHash);
    if (!valid) {
      return res.status(401).json({ error: 'Nomor HP atau PIN salah.' });
    }

    return authResponse(res, user);
  } catch (err) {
    return next(err);
  }
}

/** Masuk / daftar otomatis dengan akun Google. */
async function googleAuth(req, res, next) {
  try {
    const { googleId, email, name } = await verifyGoogleCredential(req.body.credential);

    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId }, { email }] },
      include: { subscription: true },
    });

    if (user) {
      if (!user.googleId || !user.email) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId: user.googleId || googleId, email: user.email || email },
          include: { subscription: true },
        });
      }
      return authResponse(res, user, 200, { isNew: false });
    }

    user = await prisma.user.create({
      data: {
        googleId,
        email,
        name: name.slice(0, 120),
        role: 'OWNER',
        subscription: trialSubscription(),
      },
      include: { subscription: true },
    });
    return authResponse(res, user, 201, { isNew: true });
  } catch (err) {
    return next(err);
  }
}

/** Lupa PIN: verifikasi kepemilikan akun lewat Google, lalu set PIN baru. */
async function resetPin(req, res, next) {
  try {
    const { googleId, email } = await verifyGoogleCredential(req.body.credential);

    const user = await prisma.user.findFirst({
      where: { OR: [{ googleId }, { email }] },
    });
    if (!user) {
      return res.status(404).json({
        error: 'Tidak ada akun MyKasir yang terhubung dengan akun Google ini.',
      });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        pinHash: await bcrypt.hash(req.body.pin, 10),
        googleId: user.googleId || googleId,
        email: user.email || email,
      },
      include: { subscription: true },
    });

    return authResponse(res, updated);
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { subscription: true },
    });
    if (!user) {
      return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    }
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const data = { name: req.body.name.trim() };

    if (req.body.phone !== undefined) {
      const phone = req.body.phone ? normalizePhone(req.body.phone) : null;
      if (phone) {
        const taken = await prisma.user.findFirst({ where: { phone, NOT: { id: req.user.id } } });
        if (taken) return res.status(409).json({ error: 'Nomor HP sudah dipakai akun lain.' });
      }
      data.phone = phone;
    }

    if (req.body.email !== undefined) {
      const email = req.body.email ? req.body.email.toLowerCase() : null;
      if (email) {
        const taken = await prisma.user.findFirst({ where: { email, NOT: { id: req.user.id } } });
        if (taken) return res.status(409).json({ error: 'Email sudah dipakai akun lain.' });
      }
      data.email = email;
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      include: { subscription: true },
    });
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function changePin(req, res, next) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: 'Akun tidak ditemukan.' });

    if (user.pinHash) {
      const valid = req.body.currentPin && (await bcrypt.compare(req.body.currentPin, user.pinHash));
      if (!valid) return res.status(401).json({ error: 'PIN lama salah.' });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { pinHash: await bcrypt.hash(req.body.newPin, 10) },
      include: { subscription: true },
    });
    return res.json({ user: serializeUser(updated) });
  } catch (err) {
    return next(err);
  }
}

async function linkGoogle(req, res, next) {
  try {
    const { googleId, email } = await verifyGoogleCredential(req.body.credential);

    const taken = await prisma.user.findFirst({
      where: { OR: [{ googleId }, { email }], NOT: { id: req.user.id } },
    });
    if (taken) {
      return res.status(409).json({ error: 'Akun Google ini sudah terhubung dengan akun MyKasir lain.' });
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { googleId, email },
      include: { subscription: true },
    });
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function verifyPin(req, res, next) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    }
    if (!user.pinHash) {
      return res.status(400).json({ valid: false, error: 'Anda belum membuat PIN. Buat PIN di menu Profil.' });
    }
    const valid = await bcrypt.compare(req.body.pin, user.pinHash);
    if (!valid) {
      return res.status(401).json({ valid: false, error: 'PIN salah. Silakan coba lagi.' });
    }
    return res.json({ valid: true });
  } catch (err) {
    return next(err);
  }
}

/** Ekspor seluruh data milik akun (untuk backup Google Drive / unduh lokal). */
async function exportBackup(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        subscription: true,
        shops: { include: { items: true, orders: { orderBy: { tanggal: 'asc' } }, qris: true } },
      },
    });
    if (!user) return res.status(404).json({ error: 'Akun tidak ditemukan.' });

    return res.json({
      app: 'MyKasir',
      version: 1,
      exportedAt: new Date().toISOString(),
      user: serializeUser(user),
      shops: user.shops,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  normalizePhone,
  register,
  login,
  googleAuth,
  resetPin,
  me,
  updateProfile,
  changePin,
  linkGoogle,
  verifyPin,
  exportBackup,
};
