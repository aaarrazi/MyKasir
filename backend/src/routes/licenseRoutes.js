const express = require('express');
const { z } = require('zod');
const licenseController = require('../controllers/licenseController');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const activateSchema = z.object({
  code: z.string().trim().min(6, 'Kode lisensi tidak valid.').max(32),
  deviceId: z.string().trim().min(4, 'ID perangkat tidak valid.').max(128),
  deviceName: z.string().trim().max(150).optional(),
});

const generateSchema = z.object({
  count: z.coerce.number().int().min(1).max(100).default(10),
  prefix: z.string().trim().min(2).max(6).optional(),
  buyerNote: z.string().trim().max(200).optional(),
});

const codeOnlySchema = z.object({
  code: z.string().trim().min(6, 'Kode lisensi tidak valid.').max(32),
});

router.post('/activate', validate(activateSchema), licenseController.activate);
router.post('/generate', validate(generateSchema), licenseController.generate);
router.get('/', licenseController.list);
router.post('/reset', validate(codeOnlySchema), licenseController.reset);
router.post('/revoke', validate(codeOnlySchema), licenseController.revoke);

module.exports = router;
