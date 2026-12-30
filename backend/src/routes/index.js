const express = require('express');
const authRoutes = require('./authRoutes');
const shopRoutes = require('./shopRoutes');
const itemRoutes = require('./itemRoutes');
const orderRoutes = require('./orderRoutes');
const qrisRoutes = require('./qrisRoutes');
const licenseRoutes = require('./licenseRoutes');
const prisma = require('../config/prisma');

const router = express.Router();

router.get('/health', async (_req, res) => {
  let dbStatus = 'disconnected';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'disconnected';
  }
  res.json({
    status: 'ok',
    service: 'mykasir-backend',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/shops', shopRoutes);
router.use('/items', itemRoutes);
router.use('/orders', orderRoutes);
router.use('/qris', qrisRoutes);
router.use('/licenses', licenseRoutes);

module.exports = router;
