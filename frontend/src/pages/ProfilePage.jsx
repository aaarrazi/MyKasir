import { useState, useRef } from 'react';
import {
  User,
  Phone,
  Mail,
  Save,
  KeyRound,
  ShieldCheck,
  CloudUpload,
  CloudDownload,
  Download,
  Upload,
  LogOut,
  Loader2,
} from 'lucide-react';
import BackBar from '../components/BackBar';
import { api } from '../lib/api';
import {
  googleEnabled,
  requestDriveToken,
  uploadBackupToDrive,
  listBackupsFromDrive,
  downloadBackupFromDrive,
} from '../lib/google';
import { formatTanggal } from '../lib/format';
import { hapticSuccess, hapticTap } from '../lib/haptics';

const LAST_BACKUP_KEY = 'mykasir_last_backup';

const inputClass =
  'w-full h-12 pl-11 pr-3.5 text-base font-semibold text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none placeholder:text-[#7C7C7C]/60 transition';

const pinClass =
  'w-full h-12 px-3.5 text-[18px] tracking-[0.35em] font-bold text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none placeholder:text-[#7C7C7C]/50 transition';

function Section({ title, icon: Icon, children }) {
  return (
    <section className="bg-white rounded-[18px] border border-[#E2E2E2] shadow-[0_4px_14px_rgba(24,23,37,0.03)] p-4 sm:p-5">
      <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#181725] mb-3.5">
        <Icon className="w-[18px] h-[18px] text-[#53B175]" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function IconInput({ icon: Icon, ...props }) {
  return (
    <div className="relative">
      <Icon className="w-[18px] h-[18px] text-[#7C7C7C] absolute left-3.5 top-1/2 -translate-y-1/2" />
      <input {...props} className={inputClass} />
    </div>
  );
}

function initials(name) {
  return String(name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function downloadJson(data, fileName) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ProfilePage({
  user,
  license,
  onUserUpdate,
  onDataRestored,
  onBack,
  onLogout,
  showToast,
  askConfirm,
}) {
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [email, setEmail] = useState(user.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  const [backupBusy, setBackupBusy] = useState('');
  const [lastBackup, setLastBackup] = useState(() => localStorage.getItem(LAST_BACKUP_KEY));
  const restoreInputRef = useRef(null);

  const profileDirty =
    name.trim() !== (user.name || '') ||
    phone.trim() !== (user.phone || '') ||
    email.trim().toLowerCase() !== (user.email || '');

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const data = await api.updateProfile({ name: name.trim(), phone: phone.trim(), email: email.trim() });
      onUserUpdate(data.user);
      hapticSuccess();
      showToast('Profil berhasil diperbarui!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePin(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(newPin)) {
      showToast('PIN baru harus 6 angka.', 'error');
      return;
    }
    setSavingPin(true);
    try {
      const payload = user.hasPin ? { currentPin, newPin } : { newPin };
      const data = await api.changePin(payload);
      onUserUpdate(data.user);
      setCurrentPin('');
      setNewPin('');
      hapticSuccess();
      showToast(user.hasPin ? 'PIN berhasil diganti!' : 'PIN berhasil dibuat!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPin(false);
    }
  }

  function backupFileName() {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    return `mykasir-backup-${stamp}.json`;
  }

  function markBackupDone() {
    const now = new Date().toISOString();
    localStorage.setItem(LAST_BACKUP_KEY, now);
    setLastBackup(now);
    hapticSuccess();
  }

  async function handleDriveBackup() {
    hapticTap();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('Backup Google Drive membutuhkan koneksi internet.', 'error');
      return;
    }
    setBackupBusy('drive-up');
    try {
      const token = await requestDriveToken();
      const data = await api.getBackup();
      await uploadBackupToDrive(token, backupFileName(), data);
      markBackupDone();
      showToast('Backup tersimpan di Google Drive (folder "MyKasir Backup").');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBackupBusy('');
    }
  }

  async function handleDownloadBackup() {
    hapticTap();
    setBackupBusy('download');
    try {
      const data = await api.getBackup();
      downloadJson(data, backupFileName());
      markBackupDone();
      showToast('File backup (.json) berhasil diunduh.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBackupBusy('');
    }
  }

  function confirmAndRestore(parsedData, sourceLabel) {
    const shopCount = Array.isArray(parsedData?.shops) ? parsedData.shops.length : 0;
    const exportedLabel = parsedData?.exportedAt ? formatTanggal(parsedData.exportedAt) : 'tidak diketahui';

    const runRestore = async () => {
      setBackupBusy('restore');
      try {
        const res = await api.restoreBackup(parsedData);
        if (res.user) {
          onUserUpdate(res.user);
          setName(res.user.name || '');
          setEmail(res.user.email || '');
        }
        hapticSuccess();
        showToast(
          `Data dipulihkan: ${res.shopCount} toko, ${res.itemCount} barang, ${res.orderCount} transaksi!`
        );
        onDataRestored?.();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setBackupBusy('');
      }
    };

    if (askConfirm) {
      askConfirm({
        title: 'Pulihkan Data Backup?',
        message: `Data lokal saat ini akan diganti dengan backup dari ${sourceLabel} (${shopCount} toko, dibuat ${exportedLabel}). Lanjutkan?`,
        confirmLabel: 'Ya, Pulihkan',
        danger: true,
        onConfirm: runRestore,
      });
    } else {
      runRestore();
    }
  }

  async function handleFileRestoreChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed?.app !== 'MyKasir' || !Array.isArray(parsed?.shops)) {
        showToast('File bukan backup MyKasir yang valid.', 'error');
        return;
      }
      confirmAndRestore(parsed, file.name);
    } catch {
      showToast('Gagal membaca file backup. Pastikan format .json valid.', 'error');
    }
  }

  async function handleDriveRestore() {
    hapticTap();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('Pulihkan dari Google Drive membutuhkan koneksi internet.', 'error');
      return;
    }
    setBackupBusy('drive-down');
    try {
      const token = await requestDriveToken();
      const files = await listBackupsFromDrive(token);
      if (!files.length) {
        showToast('Belum ada file backup di folder "MyKasir Backup" Google Drive.', 'info');
        return;
      }
      const latest = files[0];
      const data = await downloadBackupFromDrive(token, latest.id);
      setBackupBusy('');
      confirmAndRestore(data, `Google Drive (${latest.name})`);
    } catch (err) {
      showToast(err.message, 'error');
      setBackupBusy('');
    }
  }

  return (
    <div className="pb-24 space-y-3.5">
      <BackBar title="Profil Saya" onBack={onBack} />

      {/* Kartu identitas & status Lisensi Pro */}
      <div className="bg-gradient-to-br from-[#53B175]/15 to-[#F8A44C]/10 border border-[#53B175]/35 rounded-[18px] p-4 flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-full bg-[#53B175] text-white text-lg font-extrabold flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(83,177,117,0.3)]">
          {initials(user.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[17px] font-extrabold text-[#181725] truncate">{user.name}</div>
          <div className="text-xs font-medium text-[#7C7C7C] truncate">
            {user.phone || user.email || '-'}
          </div>
          <span className="inline-flex items-center gap-1 mt-1.5 bg-white/85 text-[#2E7D4B] border border-[#53B175]/35 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Lisensi Pro Aktif{license?.code ? ` • ${license.code}` : ''}
          </span>
        </div>
      </div>

      {/* Data profil */}
      <Section title="Data Profil" icon={User}>
        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-[#7C7C7C] mb-1">Nama</label>
            <IconInput icon={User} type="text" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#7C7C7C] mb-1">Nomor HP (WhatsApp)</label>
            <IconInput
              icon={Phone}
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081234567890"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#7C7C7C] mb-1">Email</label>
            <IconInput
              icon={Mail}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile || !profileDirty}
            className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-45 text-white font-bold text-[15px] rounded-[14px] transition"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </form>
      </Section>

      {/* Keamanan PIN */}
      <Section title="Keamanan PIN" icon={ShieldCheck}>
        <form onSubmit={handleSavePin} className="space-y-3">
          <p className="text-xs font-medium text-[#7C7C7C]">
            PIN dipakai untuk masuk aplikasi dan membuka menu Pengaturan QRIS (100% offline).
          </p>
          <div className={`grid gap-2.5 ${user.hasPin ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {user.hasPin && (
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                placeholder="PIN lama"
                aria-label="PIN lama"
                className={pinClass}
              />
            )}
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
              placeholder="PIN baru"
              aria-label="PIN baru"
              className={pinClass}
            />
          </div>
          <button
            type="submit"
            disabled={savingPin || newPin.length !== 6 || (user.hasPin && currentPin.length !== 6)}
            className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#181725] hover:bg-black active:scale-[0.98] disabled:opacity-40 text-white font-bold text-[15px] rounded-[14px] transition"
          >
            <KeyRound className="w-4 h-4" />
            {savingPin ? 'Menyimpan...' : user.hasPin ? 'Ganti PIN' : 'Buat PIN'}
          </button>
        </form>
      </Section>

      {/* Backup & Restore */}
      <Section title="Backup & Pulihkan Data" icon={CloudUpload}>
        <p className="text-xs font-medium text-[#7C7C7C] mb-3 leading-relaxed">
          Simpan salinan semua toko, barang, QRIS, dan riwayat penjualan Anda, atau pulihkan data saat pindah ke HP baru.
          {lastBackup && (
            <span className="block mt-1 font-semibold text-[#181725]">
              Backup terakhir: {formatTanggal(lastBackup)}
            </span>
          )}
        </p>

        <div className="space-y-2.5">
          {/* Backup Lokal & Drive */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadBackup}
              disabled={Boolean(backupBusy)}
              className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-50 text-white font-bold text-sm rounded-[14px] shadow-[0_6px_16px_rgba(83,177,117,0.25)] transition"
            >
              {backupBusy === 'download' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Unduh Backup (.json)
            </button>

            <button
              type="button"
              onClick={() => {
                hapticTap();
                restoreInputRef.current?.click();
              }}
              disabled={Boolean(backupBusy)}
              className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#F8A44C]/15 hover:bg-[#F8A44C]/25 active:scale-[0.98] disabled:opacity-50 text-[#9A530D] border border-[#F8A44C]/45 font-bold text-sm rounded-[14px] transition"
            >
              {backupBusy === 'restore' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              Pulihkan dari File (.json)
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileRestoreChange}
              className="hidden"
            />
          </div>

          {googleEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#E2E2E2]">
              <button
                type="button"
                onClick={handleDriveBackup}
                disabled={Boolean(backupBusy)}
                className="w-full h-11 inline-flex items-center justify-center gap-2 bg-[#F2F3F2] hover:bg-[#E2E2E2] active:scale-[0.98] disabled:opacity-50 text-[#181725] font-bold text-xs sm:text-sm rounded-[13px] transition"
              >
                {backupBusy === 'drive-up' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CloudUpload className="w-4 h-4 text-[#53B175]" />
                )}
                {backupBusy === 'drive-up' ? 'Mengunggah...' : 'Backup ke Google Drive'}
              </button>

              <button
                type="button"
                onClick={handleDriveRestore}
                disabled={Boolean(backupBusy)}
                className="w-full h-11 inline-flex items-center justify-center gap-2 bg-[#F2F3F2] hover:bg-[#E2E2E2] active:scale-[0.98] disabled:opacity-50 text-[#181725] font-bold text-xs sm:text-sm rounded-[13px] transition"
              >
                {backupBusy === 'drive-down' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CloudDownload className="w-4 h-4 text-[#3A94C8]" />
                )}
                {backupBusy === 'drive-down' ? 'Mengunduh...' : 'Pulihkan dari Drive'}
              </button>
            </div>
          )}
        </div>
      </Section>

      <button
        type="button"
        onClick={onLogout}
        className="w-full h-12 inline-flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100 active:scale-[0.98] text-rose-700 font-bold text-[15px] rounded-[14px] transition"
      >
        <LogOut className="w-4 h-4" />
        Keluar dari Akun
      </button>
    </div>
  );
}
