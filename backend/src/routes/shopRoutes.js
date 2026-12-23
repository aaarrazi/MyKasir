const express = require('express');
const { z } = require('zod');
const shopController = require('../controllers/shopController');
const { requireAuth } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const shopSchema = z.object({
  name: z.string().trim().min(2, 'Nama toko minimal 2 karakter.').max(150),
});

router.use(requireAuth);
router.get('/', shopController.listShops);
router.post('/', validate(shopSchema), shopController.createShop);
router.put('/:id', validate(shopSchema), shopController.updateShop);
router.delete('/:id', shopController.deleteShop);

module.exports = router;
