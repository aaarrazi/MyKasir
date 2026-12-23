const env = require('../config/env');

function errorHandler(err, req, res, _next) {
  if (env.nodeEnv !== 'production') {
    console.error('[API Error]', err);
  }

  // Prisma known errors
  if (err?.code === 'P2002') {
    return res.status(409).json({ error: 'Data sudah terdaftar sebelumnya.' });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Data tidak ditemukan.' });
  }

  // Payload too large
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Ukuran file terlalu besar. Maksimal 10 MB.' });
  }

  const status = err?.statusCode || 500;
  const message =
    status >= 500
      ? 'Terjadi kendala pada server. Silakan coba beberapa saat lagi.'
      : err.message || 'Permintaan tidak dapat diproses.';

  return res.status(status).json({ error: message });
}

module.exports = { errorHandler };
