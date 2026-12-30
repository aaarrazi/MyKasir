import { useState, useEffect } from 'react';
import { ShoppingCart, Eye, EyeOff, KeyRound, ArrowLeft, ShieldCheck } from 'lucide-react';
import { api, setToken } from '../lib/api';

const inputClass =
  'w-full h-12 px-3.5 text-base font-semibold text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none placeholder:text-[#7C7C7C]/60 transition';

function PinInput({ label, value, onChange, hint }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="block text-sm font-semibold text-[#7C7C7C] mb-1">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          inputMode="numeric"
          maxLength={6}
          required
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
          placeholder="••••••"
          className={`${inputClass} pr-12 text-[19px] tracking-[0.35em] font-bold`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? 'Sembunyikan PIN' : 'Lihat PIN'}
          className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#7C7C7C] hover:text-[#181725] rounded-full"
        >
          {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div>
      {hint && <p className="text-xs text-[#7C7C7C] mt-1.5">{hint}</p>}
    </div>
  );
}

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [licenseInput, setLicenseInput] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    api.hasAnyUser().then((hasUser) => {
      if (mounted && !hasUser) {
        setMode('register');
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  function switchMode(next) {
    setMode(next);
    setError('');
    setPin('');
    setNewPin('');
    setConfirmPin('');
  }

  async function finishAuth(request) {
    setLoading(true);
    setError('');
    try {
      const data = await request();
      setToken(data.token);
      onAuthSuccess(data.user, { isNew: Boolean(data.isNew) });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setError('PIN harus berupa tepat 6 angka (contoh: 123456).');
      return;
    }
    finishAuth(() =>
      mode === 'register'
        ? api.register({ name: name.trim(), phone: phone.trim(), email: email.trim(), pin })
        : api.login({ phone: phone.trim(), pin })
    );
  }

  function handleResetOffline(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(newPin) || newPin !== confirmPin) {
      setError('PIN baru harus 6 angka dan konfirmasinya harus sama.');
      return;
    }
    finishAuth(() =>
      api.resetPinOffline({
        phone: phone.trim(),
        licenseCode: licenseInput.trim(),
        newPin,
      })
    );
  }

  return (
    <div className="nectar-auth-bg min-h-dvh sm:min-h-[88dvh] sm:rounded-[28px] flex flex-col items-center justify-center px-4 py-6 sm:px-5 sm:py-8 header-safe-top sheet-safe-bottom">
      <div className="w-full max-w-md bg-white/95 sm:bg-white/90 backdrop-blur-md rounded-[24px] sm:rounded-[28px] border border-[#E2E2E2] shadow-[0_14px_36px_rgba(24,23,37,0.06)] p-5 sm:p-8">
        <div className="flex justify-center mb-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[18px] sm:rounded-[20px] bg-[#53B175] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(83,177,117,0.32)]">
            {mode === 'forgot' ? (
              <KeyRound className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.4} />
            ) : (
              <ShoppingCart className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.4} />
            )}
          </div>
        </div>

        <div className="flex justify-center mb-4">
          <span className="inline-flex items-center gap-1 bg-[#53B175]/12 text-[#2E7D4B] border border-[#53B175]/30 text-[11px] font-bold px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Lisensi Pro Aktif • 100% Offline
          </span>
        </div>

        <div className="mb-5">
          <h1 className="text-[22px] sm:text-[26px] font-extrabold text-[#181725] leading-tight">
            {mode === 'login' && 'Masuk ke MyKasir'}
            {mode === 'register' && 'Buat Akun MyKasir'}
            {mode === 'forgot' && 'Reset PIN (Offline)'}
          </h1>
          <p className="text-[13.5px] sm:text-[15px] font-medium text-[#7C7C7C] mt-1">
            {mode === 'login' && 'Masukkan Nomor HP dan PIN 6 angka Anda'}
            {mode === 'register' && 'Data tersimpan aman di HP Anda tanpa perlu kuota internet'}
            {mode === 'forgot' && 'Masukkan Nomor HP terdaftar & Kode Lisensi Anda untuk membuat PIN baru'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
            {error}
          </div>
        )}

        {mode === 'forgot' ? (
          <form onSubmit={handleResetOffline} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#7C7C7C] mb-1">
                Nomor HP Terdaftar
              </label>
              <input
                type="tel"
                inputMode="numeric"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081234567890"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#7C7C7C] mb-1">
                Kode Lisensi Pro
              </label>
              <input
                type="text"
                required
                autoCapitalize="characters"
                value={licenseInput}
                onChange={(e) => setLicenseInput(e.target.value.toUpperCase())}
                placeholder="MK-XXXX-XXXX"
                className={`${inputClass} font-mono tracking-wider`}
              />
            </div>

            <PinInput label="PIN Baru (6 Angka)" value={newPin} onChange={setNewPin} />
            <PinInput label="Ulangi PIN Baru" value={confirmPin} onChange={setConfirmPin} />
            {confirmPin.length === 6 && newPin !== confirmPin && (
              <p className="text-xs font-semibold text-rose-600 -mt-2">PIN konfirmasi belum sama.</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[54px] bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-60 text-white font-bold text-[16px] rounded-[16px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] transition"
            >
              {loading ? 'Menyimpan...' : 'Simpan PIN Baru & Masuk'}
            </button>

            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] text-sm font-bold text-[#181725]"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke halaman Masuk
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-sm font-semibold text-[#7C7C7C] mb-1">
                    Nama Pemilik / Usaha
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Warung Ibu Siti"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-[#7C7C7C] mb-1">
                  Nomor HP (WhatsApp)
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081234567890"
                  className={inputClass}
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-sm font-semibold text-[#7C7C7C] mb-1">
                    Email <span className="font-normal text-[#7C7C7C]/70">(opsional)</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <PinInput
                  label="PIN Keamanan (6 Angka)"
                  value={pin}
                  onChange={setPin}
                  hint={mode === 'register' ? 'PIN ini juga dipakai untuk membuka menu Pengaturan QRIS.' : null}
                />
                {mode === 'login' && (
                  <div className="flex justify-end mt-1">
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-bold text-[#53B175] hover:underline min-h-[32px]"
                    >
                      Lupa PIN?
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-[54px] sm:h-[58px] bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-60 text-[#FFF9FF] font-bold text-[16px] sm:text-[17px] rounded-[16px] sm:rounded-[18px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] transition"
              >
                {loading ? 'Memproses...' : mode === 'register' ? 'Daftar & Mulai Jualan' : 'Masuk'}
              </button>
            </form>

            <div className="mt-5 text-center text-[14px] font-semibold text-[#181725]">
              {mode === 'login' ? 'Belum punya akun di HP ini? ' : 'Sudah punya akun? '}
              <button
                type="button"
                onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                className="text-[#53B175] hover:underline font-bold"
              >
                {mode === 'login' ? 'Daftar Baru' : 'Masuk'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
