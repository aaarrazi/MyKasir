const express = require('express');
const { z } = require('zod');
const itemController = require('../controllers/itemController');
const { requireAuth } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const createItemSchema = z.object({
  shopId: z.coerce.number().int().positive('Toko tidak valid.'),
  nama: z.string().trim().min(1, 'Nama barang wajib diisi.').max(200),
  harga: z.coerce.number().int().min(0, 'Harga tidak boleh negatif.'),
  gambar: z.string().optional().nullable(),
  satuan: z.string().trim().min(1).max(50).default('pcs'),
});

const updateItemSchema = z.object({
  nama: z.string().trim().min(1, 'Nama barang wajib diisi.').max(200),
  harga: z.coerce.number().int().min(0, 'Harga tidak boleh negatif.'),
  gambar: z.string().optional().nullable(),
  satuan: z.string().trim().min(1).max(50).optional(),
});

router.use(requireAuth);
router.get('/:shopId', itemController.listItems);
router.post('/', validate(createItemSchema), itemController.createItem);
router.put('/:id', validate(updateItemSchema), itemController.updateItem);
router.delete('/:id', itemController.deleteItem);

module.exports = router;
