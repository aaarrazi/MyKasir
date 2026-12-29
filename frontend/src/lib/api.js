const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const TOKEN_KEY = 'mykasir_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || 'Terjadi kesalahan saat memproses permintaan.');
    err.status = res.status;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiRequest('/auth/me'),
  verifyPin: (pin) => apiRequest('/auth/verify-pin', { method: 'POST', body: JSON.stringify({ pin }) }),
  googleAuth: (credential) =>
    apiRequest('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  resetPin: (credential, pin) =>
    apiRequest('/auth/reset-pin', { method: 'POST', body: JSON.stringify({ credential, pin }) }),
  updateProfile: (payload) => apiRequest('/auth/me', { method: 'PATCH', body: JSON.stringify(payload) }),
  changePin: (payload) => apiRequest('/auth/me/pin', { method: 'POST', body: JSON.stringify(payload) }),
  linkGoogle: (credential) =>
    apiRequest('/auth/me/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  getBackup: () => apiRequest('/auth/me/backup'),

  // Shops
  getShops: () => apiRequest('/shops'),
  createShop: (name) => apiRequest('/shops', { method: 'POST', body: JSON.stringify({ name }) }),
  updateShop: (id, name) => apiRequest(`/shops/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteShop: (id) => apiRequest(`/shops/${id}`, { method: 'DELETE' }),

  // Items
  getItems: (shopId) => apiRequest(`/items/${shopId}`),
  createItem: (payload) => apiRequest('/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateItem: (id, payload) => apiRequest(`/items/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteItem: (id) => apiRequest(`/items/${id}`, { method: 'DELETE' }),

  // Orders
  getOrders: (shopId) => apiRequest(`/orders/${shopId}`),
  createOrder: (payload) => apiRequest('/orders', { method: 'POST', body: JSON.stringify(payload) }),

  // QRIS
  getQris: (shopId) => apiRequest(`/qris/${shopId}`),
  saveQris: (shopId, url) => apiRequest('/qris', { method: 'POST', body: JSON.stringify({ shopId, url }) }),
  deleteQris: (shopId) => apiRequest(`/qris/${shopId}`, { method: 'DELETE' }),
};
