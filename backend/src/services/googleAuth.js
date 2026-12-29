const { OAuth2Client } = require('google-auth-library');
const env = require('../config/env');

const client = new OAuth2Client();

/**
 * Verifikasi ID token (credential) dari Google Identity Services.
 * Mengembalikan { googleId, email, name } atau melempar error 401.
 */
async function verifyGoogleCredential(credential) {
  if (!env.googleClientId) {
    const err = new Error('Login Google belum diaktifkan di server.');
    err.statusCode = 503;
    throw err;
  }

  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified === false) {
      throw new Error('invalid payload');
    }
    return {
      googleId: payload.sub,
      email: payload.email.toLowerCase(),
      name: payload.name || payload.email.split('@')[0],
    };
  } catch {
    const err = new Error('Verifikasi akun Google gagal. Silakan coba lagi.');
    err.statusCode = 401;
    throw err;
  }
}

module.exports = { verifyGoogleCredential };
