const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const env = require('../config/env');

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
    name: user.name,
    role: user.role,
    subscription: user.subscription
      ? {
          plan: user.subscription.plan,
          status: user.subscription.status,
          validUntil: user.subscription.validUntil,
        }
      : null,
  };
}

async function register(req, res, next) {
  try {
    const phone = normalizePhone(req.body.phone);
    const { name, pin } = req.body;

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      return res.status(409).json({ error: 'Nomor HP sudah terdaftar. Silakan langsung masuk.' });
    }

    const pinHash = await bcrypt.hash(pin, 10);
    const trialDays = 14;
    const validUntil = new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        phone,
        name: name.trim(),
        pinHash,
        role: 'OWNER',
        subscription: {
          create: {
            plan: 'TRIAL',
            status: 'ACTIVE',
            validUntil,
          },
        },
      },
      include: { subscription: true },
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const phone = normalizePhone(req.body.phone);
    const { pin } = req.body;

    const user = await prisma.user.findUnique({
      where: { phone },
      include: { subscription: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Nomor HP atau PIN salah.' });
    }

    const valid = await bcrypt.compare(pin, user.pinHash);
    if (!valid) {
      return res.status(401).json({ error: 'Nomor HP atau PIN salah.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: serializeUser(user),
    });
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

async function verifyPin(req, res, next) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      return res.status(404).json({ error: 'Akun tidak ditemukan.' });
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

module.exports = {
  normalizePhone,
  register,
  login,
  me,
  verifyPin,
};
