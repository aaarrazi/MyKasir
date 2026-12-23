const prisma = require('../config/prisma');
const { uploadImageIfBase64 } = require('../services/storageService');

async function getQris(req, res, next) {
  try {
    const shopId = Number(req.params.shopId);
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId: req.user.id },
    });
    if (!shop) {
      return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    }

    const qris = await prisma.qris.findUnique({ where: { shopId } });
    return res.json({ url: qris ? qris.url : null });
  } catch (err) {
    return next(err);
  }
}

async function upsertQris(req, res, next) {
  try {
    const { shopId, url } = req.body;
    const shop = await prisma.shop.findFirst({
      where: { id: Number(shopId), userId: req.user.id },
    });
    if (!shop) {
      return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    }

    const uploadedUrl = await uploadImageIfBase64(url, `shops/${shop.id}/qris`);
    const qris = await prisma.qris.upsert({
      where: { shopId: shop.id },
      update: { url: uploadedUrl },
      create: { shopId: shop.id, url: uploadedUrl },
    });
    return res.json({ success: true, url: qris.url });
  } catch (err) {
    return next(err);
  }
}

async function deleteQris(req, res, next) {
  try {
    const shopId = Number(req.params.shopId);
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId: req.user.id },
    });
    if (!shop) {
      return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    }

    await prisma.qris.deleteMany({ where: { shopId } });
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getQris,
  upsertQris,
  deleteQris,
};
