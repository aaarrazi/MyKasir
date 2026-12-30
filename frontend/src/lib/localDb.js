import Dexie from 'dexie';

const LICENSE_STORAGE_KEY = 'mykasir_license';
const ACTIVE_USER_KEY = 'mykasir_active_user';

export const db = new Dexie('MyKasirOfflineDB');

db.version(1).stores({
  meta: 'key',
  users: '++id, &phone, email',
  shops: '++id, userId',
  items: '++id, shopId',
  orders: '++id, shopId, tanggal',
  qris: 'shopId',
});

export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (digits.startsWith('62')) return '0' + digits.slice(2);
  return digits;
}

export function normalizeLicenseCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

/**
 * Hash PIN 6 digit menggunakan Web Crypto SHA-256 (100% offline),
 * dengan fallback deterministik jika crypto.subtle tidak tersedia (misal HTTP non-localhost).
 */
async function hashPin(pin, salt = 'mykasir-v2') {
  const text = `${salt}:${String(pin || '')}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministik (FNV-1a 64-bit style hex)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  return `fb_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function serializeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    phone: user.phone || '',
    email: user.email || '',
    name: user.name,
    role: user.role || 'OWNER',
    hasPin: Boolean(user.pinHash),
    createdAt: user.createdAt,
  };
}

// ==========================================
// LISENSI (100% Lokal setelah aktivasi 1x)
// ==========================================

export async function getSavedLicense() {
  try {
    const row = await db.meta.get('license');
    if (row?.value?.code) return row.value;
  } catch {
    // Fallback ke localStorage
  }

  try {
    const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.code) {
      await db.meta.put({ key: 'license', value: parsed }).catch(() => {});
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export async function saveLicense(licenseObj) {
  await db.meta.put({ key: 'license', value: licenseObj });
  try {
    localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(licenseObj));
  } catch {
    // Abaikan jika storage penuh
  }
  return licenseObj;
}

// ==========================================
// SESI & AUTENTIKASI LOKAL (100% OFFLINE)
// ==========================================

export function getActiveUserId() {
  const raw = localStorage.getItem(ACTIVE_USER_KEY);
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export function setActiveUserId(userId) {
  if (userId) {
    localStorage.setItem(ACTIVE_USER_KEY, String(userId));
  } else {
    localStorage.removeItem(ACTIVE_USER_KEY);
  }
}

async function requireActiveUser() {
  const userId = getActiveUserId();
  if (!userId) {
    throw new Error('Silakan masuk terlebih dahulu.');
  }
  const user = await db.users.get(userId);
  if (!user) {
    setActiveUserId(null);
    throw new Error('Sesi akun tidak ditemukan. Silakan masuk lagi.');
  }
  return user;
}

export async function hasAnyLocalUser() {
  const count = await db.users.count();
  return count > 0;
}

export async function localRegister({ name, phone, email = '', pin }) {
  const cleanName = String(name || '').trim();
  const cleanPhone = normalizePhone(phone);
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (cleanName.length < 2) throw new Error('Nama minimal 2 karakter.');
  if (cleanPhone.length < 9) throw new Error('Nomor HP minimal 9 digit.');
  if (!/^\d{6}$/.test(String(pin || ''))) throw new Error('PIN harus terdiri dari tepat 6 angka.');

  const existing = await db.users.where('phone').equals(cleanPhone).first();
  if (existing) {
    throw new Error('Nomor HP sudah terdaftar di HP ini. Silakan langsung masuk.');
  }

  const now = new Date().toISOString();
  const pinHash = await hashPin(pin);
  const id = await db.users.add({
    phone: cleanPhone,
    email: cleanEmail,
    name: cleanName,
    pinHash,
    role: 'OWNER',
    createdAt: now,
    updatedAt: now,
  });

  const user = await db.users.get(id);
  setActiveUserId(id);
  return { token: `local:${id}`, user: serializeUser(user), isNew: true };
}

export async function localLogin({ phone, pin }) {
  const cleanPhone = normalizePhone(phone);
  const user = await db.users.where('phone').equals(cleanPhone).first();
  if (!user) {
    throw new Error('Nomor HP atau PIN salah.');
  }

  const hashed = await hashPin(pin);
  if (user.pinHash !== hashed) {
    throw new Error('Nomor HP atau PIN salah.');
  }

  setActiveUserId(user.id);
  return { token: `local:${user.id}`, user: serializeUser(user) };
}

export async function localMe() {
  const user = await requireActiveUser();
  return { user: serializeUser(user) };
}

export async function localVerifyPin(pin) {
  const user = await requireActiveUser();
  const hashed = await hashPin(pin);
  if (user.pinHash !== hashed) {
    throw new Error('PIN salah. Silakan coba lagi.');
  }
  return { valid: true };
}

export async function localUpdateProfile({ name, phone, email }) {
  const user = await requireActiveUser();
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2) throw new Error('Nama minimal 2 karakter.');

  const cleanPhone = phone !== undefined ? normalizePhone(phone) : user.phone;
  if (cleanPhone && cleanPhone.length < 9) throw new Error('Nomor HP minimal 9 digit.');
  if (cleanPhone && cleanPhone !== user.phone) {
    const taken = await db.users.where('phone').equals(cleanPhone).first();
    if (taken && taken.id !== user.id) {
      throw new Error('Nomor HP sudah dipakai akun lain di perangkat ini.');
    }
  }

  const cleanEmail = email !== undefined ? String(email || '').trim().toLowerCase() : user.email;
  await db.users.update(user.id, {
    name: cleanName,
    phone: cleanPhone,
    email: cleanEmail,
    updatedAt: new Date().toISOString(),
  });

  const updated = await db.users.get(user.id);
  return { user: serializeUser(updated) };
}

export async function localChangePin({ currentPin, newPin }) {
  const user = await requireActiveUser();
  if (!/^\d{6}$/.test(String(newPin || ''))) {
    throw new Error('PIN baru harus terdiri dari tepat 6 angka.');
  }

  if (user.pinHash) {
    const currentHash = await hashPin(currentPin);
    if (user.pinHash !== currentHash) {
      throw new Error('PIN lama salah.');
    }
  }

  const nextHash = await hashPin(newPin);
  await db.users.update(user.id, {
    pinHash: nextHash,
    updatedAt: new Date().toISOString(),
  });
  const updated = await db.users.get(user.id);
  return { user: serializeUser(updated) };
}

/**
 * Lupa PIN 100% Offline: verifikasi dengan Nomor HP terdaftar + Kode Lisensi aktif di perangkat ini.
 */
export async function localResetPinOffline({ phone, licenseCode, newPin }) {
  if (!/^\d{6}$/.test(String(newPin || ''))) {
    throw new Error('PIN baru harus terdiri dari tepat 6 angka.');
  }

  const savedLicense = await getSavedLicense();
  if (!savedLicense?.code) {
    throw new Error('Lisensi perangkat tidak ditemukan.');
  }

  if (normalizeLicenseCode(licenseCode) !== normalizeLicenseCode(savedLicense.code)) {
    throw new Error('Kode lisensi tidak cocok dengan lisensi aktif di perangkat ini.');
  }

  const cleanPhone = normalizePhone(phone);
  const user = await db.users.where('phone').equals(cleanPhone).first();
  if (!user) {
    throw new Error('Nomor HP tidak terdaftar di perangkat ini.');
  }

  const nextHash = await hashPin(newPin);
  await db.users.update(user.id, {
    pinHash: nextHash,
    updatedAt: new Date().toISOString(),
  });

  const updated = await db.users.get(user.id);
  setActiveUserId(updated.id);
  return { token: `local:${updated.id}`, user: serializeUser(updated) };
}

// ==========================================
// SHOPS, ITEMS, ORDERS, QRIS (100% OFFLINE)
// ==========================================

export async function localGetShops() {
  const user = await requireActiveUser();
  return db.shops.where('userId').equals(user.id).toArray();
}

export async function localCreateShop(name) {
  const user = await requireActiveUser();
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Nama toko wajib diisi.');
  const now = new Date().toISOString();
  const id = await db.shops.add({
    userId: user.id,
    name: cleanName,
    createdAt: now,
    updatedAt: now,
  });
  return db.shops.get(id);
}

export async function localUpdateShop(id, name) {
  const user = await requireActiveUser();
  const shop = await db.shops.get(Number(id));
  if (!shop || shop.userId !== user.id) throw new Error('Toko tidak ditemukan.');
  await db.shops.update(shop.id, { name: String(name || '').trim(), updatedAt: new Date().toISOString() });
  return db.shops.get(shop.id);
}

export async function localDeleteShop(id) {
  const user = await requireActiveUser();
  const shopId = Number(id);
  const shop = await db.shops.get(shopId);
  if (!shop || shop.userId !== user.id) throw new Error('Toko tidak ditemukan.');
  await db.transaction('rw', db.shops, db.items, db.orders, db.qris, async () => {
    await db.items.where('shopId').equals(shopId).delete();
    await db.orders.where('shopId').equals(shopId).delete();
    await db.qris.delete(shopId);
    await db.shops.delete(shopId);
  });
  return { deleted: true };
}

export async function localGetItems(shopId) {
  await requireActiveUser();
  const items = await db.items.where('shopId').equals(Number(shopId)).toArray();
  return items.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
}

export async function localCreateItem(payload) {
  await requireActiveUser();
  const now = new Date().toISOString();
  const id = await db.items.add({
    shopId: Number(payload.shopId),
    nama: String(payload.nama || '').trim(),
    harga: Number(payload.harga) || 0,
    satuan: payload.satuan || 'pcs',
    gambar: payload.gambar || null,
    createdAt: now,
    updatedAt: now,
  });
  return db.items.get(id);
}

export async function localUpdateItem(id, payload) {
  await requireActiveUser();
  const itemId = Number(id);
  const existing = await db.items.get(itemId);
  if (!existing) throw new Error('Barang tidak ditemukan.');
  await db.items.update(itemId, {
    nama: String(payload.nama ?? existing.nama).trim(),
    harga: payload.harga !== undefined ? Number(payload.harga) || 0 : existing.harga,
    satuan: payload.satuan || existing.satuan,
    gambar: payload.gambar !== undefined ? payload.gambar : existing.gambar,
    updatedAt: new Date().toISOString(),
  });
  return db.items.get(itemId);
}

export async function localDeleteItem(id) {
  await requireActiveUser();
  await db.items.delete(Number(id));
  return { deleted: true };
}

export async function localGetOrders(shopId) {
  await requireActiveUser();
  const orders = await db.orders.where('shopId').equals(Number(shopId)).toArray();
  return orders.sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
}

export async function localCreateOrder(payload) {
  await requireActiveUser();
  const now = new Date().toISOString();
  const total = Number(payload.total) || 0;
  const kembali = Number(payload.kembali) || 0;
  const id = await db.orders.add({
    shopId: Number(payload.shopId),
    tanggal: now,
    items: Array.isArray(payload.items) ? payload.items : [],
    total,
    metode: String(payload.metode || 'CASH').toUpperCase(),
    bayar: payload.bayar !== undefined ? Number(payload.bayar) : total + kembali,
    kembali,
    createdAt: now,
  });
  return db.orders.get(id);
}

export async function localGetQris(shopId) {
  await requireActiveUser();
  const row = await db.qris.get(Number(shopId));
  return row ? { shopId: row.shopId, url: row.url } : { shopId: Number(shopId), url: null };
}

export async function localSaveQris(shopId, url) {
  await requireActiveUser();
  const cleanUrl = String(url || '').trim();
  const id = Number(shopId);
  await db.qris.put({ shopId: id, url: cleanUrl, updatedAt: new Date().toISOString() });
  return { shopId: id, url: cleanUrl };
}

export async function localDeleteQris(shopId) {
  await requireActiveUser();
  await db.qris.delete(Number(shopId));
  return { deleted: true };
}

// ==========================================
// BACKUP & RESTORE LENGKAP
// ==========================================

export async function localExportBackup() {
  const user = await requireActiveUser();
  const shops = await db.shops.where('userId').equals(user.id).toArray();

  const fullShops = await Promise.all(
    shops.map(async (shop) => {
      const [items, orders, qris] = await Promise.all([
        db.items.where('shopId').equals(shop.id).toArray(),
        db.orders.where('shopId').equals(shop.id).toArray(),
        db.qris.get(shop.id),
      ]);
      orders.sort((a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime());
      return {
        ...shop,
        items,
        orders,
        qris: qris || null,
      };
    })
  );

  return {
    app: 'MyKasir',
    version: 2,
    exportedAt: new Date().toISOString(),
    user: serializeUser(user),
    shops: fullShops,
  };
}

export async function localRestoreBackup(backupData) {
  const user = await requireActiveUser();

  if (!backupData || backupData.app !== 'MyKasir' || !Array.isArray(backupData.shops)) {
    throw new Error('File backup tidak valid. Pastikan file berasal dari Backup MyKasir (.json).');
  }

  let shopCount = 0;
  let itemCount = 0;
  let orderCount = 0;

  await db.transaction('rw', db.users, db.shops, db.items, db.orders, db.qris, async () => {
    // Hapus data toko lama milik akun aktif sebelum restore
    const existingShops = await db.shops.where('userId').equals(user.id).toArray();
    for (const oldShop of existingShops) {
      await db.items.where('shopId').equals(oldShop.id).delete();
      await db.orders.where('shopId').equals(oldShop.id).delete();
      await db.qris.delete(oldShop.id);
      await db.shops.delete(oldShop.id);
    }

    // Pulihkan tiap toko beserta barang, riwayat, dan QRIS
    const now = new Date().toISOString();
    for (const rawShop of backupData.shops) {
      const newShopId = await db.shops.add({
        userId: user.id,
        name: String(rawShop.name || 'Toko Saya').trim(),
        createdAt: rawShop.createdAt || now,
        updatedAt: now,
      });
      shopCount += 1;

      const rawItems = Array.isArray(rawShop.items) ? rawShop.items : [];
      for (const it of rawItems) {
        await db.items.add({
          shopId: newShopId,
          nama: String(it.nama || '').trim(),
          harga: Number(it.harga) || 0,
          satuan: it.satuan || 'pcs',
          gambar: it.gambar || null,
          createdAt: it.createdAt || now,
          updatedAt: it.updatedAt || now,
        });
        itemCount += 1;
      }

      const rawOrders = Array.isArray(rawShop.orders) ? rawShop.orders : [];
      for (const ord of rawOrders) {
        await db.orders.add({
          shopId: newShopId,
          tanggal: ord.tanggal || ord.createdAt || now,
          items: Array.isArray(ord.items) ? ord.items : [],
          total: Number(ord.total) || 0,
          metode: String(ord.metode || 'CASH').toUpperCase(),
          bayar: Number(ord.bayar ?? ord.total) || 0,
          kembali: Number(ord.kembali) || 0,
          createdAt: ord.createdAt || ord.tanggal || now,
        });
        orderCount += 1;
      }

      if (rawShop.qris?.url) {
        await db.qris.put({
          shopId: newShopId,
          url: rawShop.qris.url,
          updatedAt: rawShop.qris.updatedAt || now,
        });
      }
    }

    // Perbarui nama / email profil jika tersedia di backup
    if (backupData.user?.name) {
      await db.users.update(user.id, {
        name: String(backupData.user.name).trim(),
        email: backupData.user.email ? String(backupData.user.email).trim().toLowerCase() : user.email,
        updatedAt: now,
      });
    }
  });

  const updatedUser = await db.users.get(user.id);
  return {
    user: serializeUser(updatedUser),
    shopCount,
    itemCount,
    orderCount,
  };
}
