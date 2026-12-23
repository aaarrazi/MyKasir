const prisma = require('../config/prisma');

async function listOrders(req, res, next) {
  try {
    const shopId = Number(req.params.shopId);
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId: req.user.id },
    });
    if (!shop) {
      return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    }

    const orders = await prisma.order.findMany({
      where: { shopId },
      orderBy: { tanggal: 'desc' },
    });
    return res.json(orders);
  } catch (err) {
    return next(err);
  }
}

async function createOrder(req, res, next) {
  try {
    const { shopId, items, total, metode, bayar, kembali } = req.body;
    const shop = await prisma.shop.findFirst({
      where: { id: Number(shopId), userId: req.user.id },
    });
    if (!shop) {
      return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    }

    const order = await prisma.order.create({
      data: {
        shopId: shop.id,
        tanggal: new Date(),
        items,
        total,
        metode: metode.toUpperCase(),
        bayar: bayar ?? total + (kembali || 0),
        kembali: kembali || 0,
      },
    });
    return res.status(201).json(order);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listOrders,
  createOrder,
};
