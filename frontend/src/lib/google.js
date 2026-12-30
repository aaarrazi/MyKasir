/**
 * Helper Google Identity Services (login Google) & Google Drive API (backup).
 * Aktif hanya jika VITE_GOOGLE_CLIENT_ID diisi.
 */
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const BACKUP_FOLDER = 'MyKasir Backup';

export const googleEnabled = Boolean(CLIENT_ID);

let loader = null;

export function loadGoogle() {
  if (window.google?.accounts) return Promise.resolve(window.google);
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve(window.google);
      script.onerror = () => {
        loader = null;
        reject(new Error('Gagal memuat layanan Google. Periksa koneksi internet.'));
      };
      document.head.appendChild(script);
    });
  }
  return loader;
}

/** Render tombol resmi "Sign in with Google" ke dalam elemen. */
export async function renderGoogleButton(element, { onCredential, text = 'signin_with' }) {
  const google = await loadGoogle();
  google.accounts.id.initialize({
    client_id: CLIENT_ID,
    callback: (response) => onCredential(response.credential),
    ux_mode: 'popup',
    cancel_on_tap_outside: true,
  });
  element.innerHTML = '';
  google.accounts.id.renderButton(element, {
    theme: 'outline',
    size: 'large',
    shape: 'pill',
    text,
    locale: 'id',
    width: Math.min(400, Math.max(220, element.offsetWidth || 320)),
  });
}

/** Minta izin akses Google Drive (hanya file yang dibuat MyKasir). */
export async function requestDriveToken() {
  const google = await loadGoogle();
  return new Promise((resolve, reject) => {
    const tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: (response) => {
        if (response.error) reject(new Error('Izin akses Google Drive ditolak.'));
        else resolve(response.access_token);
      },
      error_callback: (err) =>
        reject(
          new Error(
            err?.type === 'popup_closed'
              ? 'Jendela login Google ditutup sebelum selesai.'
              : 'Gagal membuka izin Google Drive. Izinkan pop-up lalu coba lagi.'
          )
        ),
    });
    tokenClient.requestAccessToken({ prompt: '' });
  });
}

async function driveFetch(token, url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) },
  });
  if (!res.ok) throw new Error('Permintaan ke Google Drive gagal. Silakan coba lagi.');
  return res.json();
}

async function ensureBackupFolder(token) {
  const q = encodeURIComponent(
    `name='${BACKUP_FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const found = await driveFetch(token, `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`);
  if (found.files?.length) return found.files[0].id;

  const created = await driveFetch(token, 'https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: BACKUP_FOLDER, mimeType: 'application/vnd.google-apps.folder' }),
  });
  return created.id;
}

/** Unggah data JSON sebagai file baru di folder "MyKasir Backup". */
export async function uploadBackupToDrive(token, fileName, data) {
  const folderId = await ensureBackupFolder(token);
  const boundary = `mykasir_${Date.now()}`;
  const metadata = { name: fileName, mimeType: 'application/json', parents: [folderId] };
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(data)}\r\n` +
    `--${boundary}--`;

  return driveFetch(
    token,
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    }
  );
}

/** Ambil daftar file backup terbaru dari folder "MyKasir Backup" di Google Drive. */
export async function listBackupsFromDrive(token) {
  const folderId = await ensureBackupFolder(token);
  const q = encodeURIComponent(
    `'${folderId}' in parents and mimeType='application/json' and trashed=false`
  );
  const res = await driveFetch(
    token,
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&pageSize=10&fields=files(id,name,modifiedTime,size)`
  );
  return res.files || [];
}

/** Unduh isi JSON file backup dari Google Drive. */
export async function downloadBackupFromDrive(token, fileId) {
  return driveFetch(
    token,
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`
  );
}
