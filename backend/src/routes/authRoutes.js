const express = require('express');
const { z } = require('zod');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const phoneSchema = z
  .string()
  .trim()
  .min(9, 'Nomor HP minimal 9 digit.')
  .max(20, 'Nomor HP maksimal 20 karakter.')
  .regex(/^[+\d\s-]+$/, 'Nomor HP hanya boleh berisi angka.');

const pinSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'PIN harus terdiri dari tepat 6 angka.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120),
  phone: phoneSchema,
  pin: pinSchema,
});

const loginSchema = z.object({
  phone: phoneSchema,
  pin: pinSchema,
});

const verifyPinSchema = z.object({
  pin: pinSchema,
});

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.get('/me', requireAuth, authController.me);
router.post('/verify-pin', requireAuth, validate(verifyPinSchema), authController.verifyPin);

module.exports = router;
