const express = require('express');
const { z } = require('zod');
const orderController = require('../controllers/orderController');
const { requireAuth } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const cartItemSchema = z.object({
  id: z.coerce.number().int(),
  nama: z.string().min(1),
  harga: z.coerce.number().min(0),
  qty: z.coerce.number().positive(),
  satuan: z.string().min(1),
});

const createOrderSchema = z.object({
  shopId: z.coerce.number().int().positive(),
  items: z.array(cartItemSchema).min(1, 'Keranjang belanja tidak boleh kosong.'),
  total: z.coerce.number().int().min(0),
  metode: z.enum(['CASH', 'QRIS', 'cash', 'qris']),
  bayar: z.coerce.number().int().min(0).optional(),
  kembali: z.coerce.number().int().min(0).default(0),
});

router.use(requireAuth);
router.get('/:shopId', orderController.listOrders);
router.post('/', validate(createOrderSchema), orderController.createOrder);

module.exports = router;
