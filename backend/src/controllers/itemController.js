const prisma = require('../config/prisma');
const { uploadImageIfBase64 } = require('../services/storageService');

async function verifyShopOwnership(shopId, userId) {
  return prisma.shop.findFirst({
    where: { id: Number(shopId), userId },
  });
}

async function listItems(req, res, next) {
  try {
    const shop = await verifyShopOwnership(req.params.shopId, req.user.id);
    if (!shop) {
      return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    }

    const items = await prisma.item.findMany({
      where: { shopId: shop.id },
      orderBy: { id: 'desc' },
    });
    return res.json(items);
  } catch (err) {
    return next(err);
  }
}

async function createItem(req, res, next) {
  try {
    const { shopId, nama, harga, gambar, satuan } = req.body;
    const shop = await verifyShopOwnership(shopId, req.user.id);
    if (!shop) {
      return res.status(404).json({ error: 'Toko tidak ditemukan.' });
    }

    const imageUrl = await uploadImageIfBase64(gambar, `shops/${shop.id}/items`);
    const item = await prisma.item.create({
      data: {
        shopId: shop.id,
        nama: nama.trim(),
        harga,
        gambar: imageUrl,
        satuan: satuan || 'pcs',
      },
    });
    return res.status(201).json(item);
  } catch (err) {
    return next(err);
  }
}

async function updateItem(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.item.findUnique({
      where: { id },
      include: { shop: true },
    });

    if (!existing || existing.shop.userId !== req.user.id) {
      return res.status(404).json({ error: 'Barang tidak ditemukan.' });
    }

    const { nama, harga, gambar, satuan } = req.body;
    const imageUrl =
      gambar !== undefined
        ? await uploadImageIfBase64(gambar, `shops/${existing.shopId}/items`)
        : existing.gambar;

    const updated = await prisma.item.update({
      where: { id },
      data: {
        nama: nama.trim(),
        harga,
        gambar: imageUrl,
        satuan: satuan || existing.satuan,
      },
    });
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
}

async function deleteItem(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.item.findUnique({
      where: { id },
      include: { shop: true },
    });

    if (!existing || existing.shop.userId !== req.user.id) {
      return res.status(404).json({ error: 'Barang tidak ditemukan.' });
    }

    await prisma.item.delete({ where: { id } });
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listItems,
  createItem,
  updateItem,
  deleteItem,
};
