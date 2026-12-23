const express = require('express');
const { z } = require('zod');
const qrisController = require('../controllers/qrisController');
const { requireAuth } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const qrisSchema = z.object({
  shopId: z.coerce.number().int().positive(),
  url: z.string().trim().min(1, 'Gambar atau URL QRIS wajib diisi.'),
});

router.use(requireAuth);
router.get('/:shopId', qrisController.getQris);
router.post('/', validate(qrisSchema), qrisController.upsertQris);
router.delete('/:shopId', qrisController.deleteQris);

module.exports = router;
