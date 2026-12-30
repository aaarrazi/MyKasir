import { getDeviceInfo } from './device';
import {
  getSavedLicense,
  saveLicense,
  getActiveUserId,
  setActiveUserId,
  hasAnyLocalUser,
  localRegister,
  localLogin,
  localMe,
  localVerifyPin,
  localUpdateProfile,
  localChangePin,
  localResetPinOffline,
  localGetShops,
  localCreateShop,
  localUpdateShop,
  localDeleteShop,
  localGetItems,
  localCreateItem,
  localUpdateItem,
  localDeleteItem,
  localGetOrders,
  localCreateOrder,
  localGetQris,
  localSaveQris,
  localDeleteQris,
  localExportBackup,
  localRestoreBackup,
} from './localDb';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function getToken() {
  const uid = getActiveUserId();
  return uid ? `local:${uid}` : null;
}

export function setToken(token) {
  if (!token) {
    setActiveUserId(null);
    return;
  }
  const match = String(token).match(/^local:(\d+)$/);
  if (match) {
    setActiveUserId(Number(match[1]));
  }
}

/**
 * Satu-satunya panggilan jaringan ke backend Vercel:
 * Verifikasi Kode Lisensi 1x saat aktivasi perangkat.
 */
async function activateLicenseOnline(code) {
  const { deviceId, deviceName } = await getDeviceInfo();

  let res;
  try {
    res = await fetch(`${API_URL}/licenses/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, deviceId, deviceName }),
    });
  } catch {
    throw new Error('Aktivasi pertama membutuhkan koneksi internet. Periksa sinyal Anda lalu coba lagi.');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error(data?.error || 'Gagal mengaktifkan kode lisensi.');
  }

  await saveLicense(data.license);
  return data.license;
}

export const api = {
  // Lisensi (Aktivasi 1x online, selanjutnya 100% offline)
  getLicense: () => getSavedLicense(),
  activateLicense: (code) => activateLicenseOnline(code),

  // Auth & Profil (100% Offline di perangkat)
  hasAnyUser: () => hasAnyLocalUser(),
  register: (payload) => localRegister(payload),
  login: (payload) => localLogin(payload),
  me: () => localMe(),
  verifyPin: (pin) => localVerifyPin(pin),
  updateProfile: (payload) => localUpdateProfile(payload),
  changePin: (payload) => localChangePin(payload),
  resetPinOffline: (payload) => localResetPinOffline(payload),

  // Backup & Restore (100% Offline + Google Drive saat online)
  getBackup: () => localExportBackup(),
  restoreBackup: (backupData) => localRestoreBackup(backupData),

  // Shops (100% Offline)
  getShops: () => localGetShops(),
  createShop: (name) => localCreateShop(name),
  updateShop: (id, name) => localUpdateShop(id, name),
  deleteShop: (id) => localDeleteShop(id),

  // Items (100% Offline)
  getItems: (shopId) => localGetItems(shopId),
  createItem: (payload) => localCreateItem(payload),
  updateItem: (id, payload) => localUpdateItem(id, payload),
  deleteItem: (id) => localDeleteItem(id),

  // Orders (100% Offline)
  getOrders: (shopId) => localGetOrders(shopId),
  createOrder: (payload) => localCreateOrder(payload),

  // QRIS (100% Offline)
  getQris: (shopId) => localGetQris(shopId),
  saveQris: (shopId, url) => localSaveQris(shopId, url),
  deleteQris: (shopId) => localDeleteQris(shopId),
};
