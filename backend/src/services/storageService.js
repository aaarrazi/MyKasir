const crypto = require('crypto');
const supabase = require('../config/supabase');
const env = require('../config/env');

const DATA_URL_REGEX = /^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/;

/**
 * Jika input adalah Data URL base64 dan Supabase Storage terkonfigurasi,
 * unggah ke Supabase Storage dan kembalikan public URL.
 * Jika Supabase Storage belum dikonfigurasi, kembalikan input apa adanya sebagai fallback.
 */
async function uploadImageIfBase64(imageInput, folder = 'items') {
  if (!imageInput || typeof imageInput !== 'string') {
    return null;
  }

  const trimmed = imageInput.trim();
  if (!trimmed) return null;

  const match = trimmed.match(DATA_URL_REGEX);
  if (!match) {
    // Sudah berupa URL biasa (http/https)
    return trimmed;
  }

  if (!supabase) {
    // Fallback aman jika bucket Supabase Storage belum disiapkan
    return trimmed;
  }

  const mimeType = match[1];
  const base64Data = match[2];
  const ext = mimeType.split('/')[1] === 'jpeg' ? 'jpg' : mimeType.split('/')[1];
  const buffer = Buffer.from(base64Data, 'base64');
  const fileName = `${folder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

  const { error } = await supabase.storage
    .from(env.supabaseStorageBucket)
    .upload(fileName, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (error) {
    console.warn('[Storage] Gagal upload ke Supabase Storage, menggunakan fallback:', error.message);
    return trimmed;
  }

  const { data } = supabase.storage
    .from(env.supabaseStorageBucket)
    .getPublicUrl(fileName);

  return data?.publicUrl || trimmed;
}

module.exports = {
  uploadImageIfBase64,
};
