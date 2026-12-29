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

const credentialSchema = z.string().min(20, 'Token Google tidak valid.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120),
  phone: phoneSchema,
  pin: pinSchema,
});

const loginSchema = z.object({
  phone: phoneSchema,
  pin: pinSchema,
});

const verifyPinSchema = z.object({ pin: pinSchema });

const googleSchema = z.object({ credential: credentialSchema });

const resetPinSchema = z.object({ credential: credentialSchema, pin: pinSchema });

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120),
  phone: z.union([phoneSchema, z.literal('')]).optional(),
  email: z.union([z.string().trim().email('Format email tidak valid.').max(190), z.literal('')]).optional(),
});

const changePinSchema = z.object({
  currentPin: pinSchema.optional(),
  newPin: pinSchema,
});

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/google', validate(googleSchema), authController.googleAuth);
router.post('/reset-pin', validate(resetPinSchema), authController.resetPin);

router.get('/me', requireAuth, authController.me);
router.patch('/me', requireAuth, validate(profileSchema), authController.updateProfile);
router.post('/me/pin', requireAuth, validate(changePinSchema), authController.changePin);
router.post('/me/google', requireAuth, validate(googleSchema), authController.linkGoogle);
router.get('/me/backup', requireAuth, authController.exportBackup);
router.post('/verify-pin', requireAuth, validate(verifyPinSchema), authController.verifyPin);

module.exports = router;
