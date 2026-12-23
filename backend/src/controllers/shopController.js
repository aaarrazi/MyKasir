const prisma = require('../config/prisma');

async function listShops(req, res, next) {
  try {
    const shops = await prisma.shop.findMany({
      where: { userId: req.user.id },
      orderBy: { id: 'asc' },
    });
    return res.json(shops);
  } catch (err) {
    return next(err);
  }
}

async function createShop(req, res, next) {
  try {
    const shop = await prisma.shop.create({
      data: {
        userId: req.user.id,
        name: req.body.name.trim(),
      },
    });
    return res.status(201).json(shop);
  } catch (err) {
    return next(err);
  }
}

async function updateShop(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.shop.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    }

    const updated = await prisma.shop.update({
      where: { id },
      data: { name: req.body.name.trim() },
    });
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
}

async function deleteShop(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.shop.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    }

    await prisma.shop.delete({ where: { id } });
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listShops,
  createShop,
  updateShop,
  deleteShop,
};
