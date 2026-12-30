import { Device } from '@capacitor/device';

const DEVICE_ID_KEY = 'mykasir_device_id';

function randomUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'web-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

/**
 * Mengambil ID perangkat persisten (Android hardware ID via Capacitor Device,
 * atau UUID persisten di browser web) beserta nama perangkat yang terbaca.
 */
export async function getDeviceInfo() {
  let deviceId = '';
  let deviceName = 'Perangkat Web';

  try {
    const [idRes, info] = await Promise.all([
      Device.getId().catch(() => null),
      Device.getInfo().catch(() => null),
    ]);

    if (idRes?.identifier) {
      deviceId = String(idRes.identifier).trim();
    }
    if (info) {
      const platform = info.platform ? info.platform.toUpperCase() : 'WEB';
      const model = info.model || info.manufacturer || '';
      deviceName = model ? `${platform} • ${model}` : platform;
    }
  } catch {
    // Fallback ke browser
  }

  if (!deviceId) {
    deviceId = localStorage.getItem(DEVICE_ID_KEY) || '';
    if (!deviceId) {
      deviceId = randomUuid();
    }
  }

  try {
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  } catch {
    // Abaikan jika storage penuh
  }

  return { deviceId, deviceName };
}

export function formatShortDeviceId(deviceId) {
  const clean = String(deviceId || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  if (!clean) return '---';
  const head = clean.slice(0, 4);
  const tail = clean.slice(-4);
  return `DEV-${head}-${tail}`;
}
