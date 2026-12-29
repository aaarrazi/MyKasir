import { useState } from 'react';
import {
  User,
  Phone,
  Mail,
  Save,
  KeyRound,
  ShieldCheck,
  CloudUpload,
  Download,
  LogOut,
  Sparkles,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import BackBar from '../components/BackBar';
import GoogleButton from '../components/GoogleButton';
import { api } from '../lib/api';
import { googleEnabled, requestDriveToken, uploadBackupToDrive } from '../lib/google';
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

export default function ProfilePage({ user, onUserUpdate, onBack, onLogout, showToast }) {
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [email, setEmail] = useState(user.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  const [backupBusy, setBackupBusy] = useState('');
  const [lastBackup, setLastBackup] = useState(() => localStorage.getItem(LAST_BACKUP_KEY));

  const daysLeft = user.subscription?.validUntil
    ? Math.max(0, Math.ceil((new Date(user.subscription.validUntil) - Date.now()) / 86400000))
    : null;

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

  async function handleLinkGoogle(credential) {
    try {
      const data = await api.linkGoogle(credential);
      onUserUpdate(data.user);
      setEmail(data.user.email || '');
      hapticSuccess();
      showToast('Akun Google berhasil dihubungkan!');
    } catch (err) {
      showToast(err.message, 'error');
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
    setBackupBusy('drive');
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
      showToast('File backup berhasil diunduh.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBackupBusy('');
    }
  }

  return (
    <div className="pb-24 space-y-3.5">
      <BackBar title="Profil Saya" onBack={onBack} />

      {/* Kartu identitas */}
      <div className="bg-gradient-to-br from-[#53B175]/15 to-[#F8A44C]/10 border border-[#53B175]/35 rounded-[18px] p-4 flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-full bg-[#53B175] text-white text-lg font-extrabold flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(83,177,117,0.3)]">
          {initials(user.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[17px] font-extrabold text-[#181725] truncate">{user.name}</div>
          <div className="text-xs font-medium text-[#7C7C7C] truncate">
            {user.email || user.phone || '-'}
          </div>
          {daysLeft !== null && (
            <span className="inline-flex items-center gap-1 mt-1.5 bg-white/80 text-[#2E7D4B] border border-[#53B175]/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" />
              {user.subscription.plan === 'TRIAL' ? 'Masa Trial' : `Paket ${user.subscription.plan}`} • sisa {daysLeft} hari
            </span>
          )}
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

      {/* Keamanan */}
      <Section title="Keamanan Akun" icon={ShieldCheck}>
        <form onSubmit={handleSavePin} className="space-y-3">
          <p className="text-xs font-medium text-[#7C7C7C]">
            {user.hasPin
              ? 'PIN dipakai untuk masuk dengan Nomor HP dan membuka Pengaturan QRIS.'
              : 'Anda belum punya PIN. Buat PIN agar bisa masuk dengan Nomor HP dan membuka Pengaturan QRIS.'}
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

        {googleEnabled && (
          <div className="mt-4 pt-4 border-t border-[#E2E2E2]">
            <div className="text-xs font-bold text-[#7C7C7C] mb-2">Akun Google</div>
            {user.googleLinked ? (
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2E7D4B] bg-[#53B175]/10 rounded-[12px] px-3 py-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">Terhubung: {user.email}</span>
              </div>
            ) : (
              <>
                <p className="text-xs text-[#7C7C7C] mb-2.5">
                  Hubungkan Google agar bisa masuk tanpa PIN dan memulihkan PIN jika lupa.
                </p>
                <GoogleButton text="continue_with" onCredential={handleLinkGoogle} />
              </>
            )}
          </div>
        )}
      </Section>

      {/* Backup */}
      <Section title="Backup Data" icon={CloudUpload}>
        <p className="text-xs font-medium text-[#7C7C7C] mb-3">
          Simpan salinan semua toko, barang, QRIS, dan riwayat penjualan Anda.
          {lastBackup && (
            <span className="block mt-1 font-semibold text-[#181725]">
              Backup terakhir: {formatTanggal(lastBackup)}
            </span>
          )}
        </p>
        <div className="space-y-2.5">
          {googleEnabled && (
            <button
              type="button"
              onClick={handleDriveBackup}
              disabled={Boolean(backupBusy)}
              className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-50 text-white font-bold text-[15px] rounded-[14px] shadow-[0_6px_16px_rgba(83,177,117,0.28)] transition"
            >
              {backupBusy === 'drive' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudUpload className="w-4 h-4" />
              )}
              {backupBusy === 'drive' ? 'Mengunggah ke Drive...' : 'Backup ke Google Drive'}
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadBackup}
            disabled={Boolean(backupBusy)}
            className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#F2F3F2] hover:bg-[#E2E2E2] active:scale-[0.98] disabled:opacity-50 text-[#181725] font-bold text-[15px] rounded-[14px] transition"
          >
            {backupBusy === 'download' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Unduh File Backup (.json)
          </button>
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
