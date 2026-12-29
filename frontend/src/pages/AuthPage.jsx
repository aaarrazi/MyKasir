import { useState } from 'react';
import { ShoppingCart, Eye, EyeOff, KeyRound, ArrowLeft } from 'lucide-react';
import { api, setToken } from '../lib/api';
import { googleEnabled } from '../lib/google';
import GoogleButton from '../components/GoogleButton';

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

function Divider() {
  return (
    <div className="flex items-center gap-3 my-5">
      <div className="h-px flex-1 bg-[#E2E2E2]" />
      <span className="text-xs font-semibold text-[#7C7C7C]">atau</span>
      <div className="h-px flex-1 bg-[#E2E2E2]" />
    </div>
  );
}

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
        ? api.register({ name: name.trim(), phone: phone.trim(), pin })
        : api.login({ phone: phone.trim(), pin })
    );
  }

  function handleGoogle(credential) {
    finishAuth(() => api.googleAuth(credential));
  }

  function handleResetWithGoogle(credential) {
    if (!/^\d{6}$/.test(newPin) || newPin !== confirmPin) {
      setError('Isi PIN baru 6 angka dan pastikan konfirmasinya sama.');
      return;
    }
    finishAuth(() => api.resetPin(credential, newPin));
  }

  const resetPinReady = /^\d{6}$/.test(newPin) && newPin === confirmPin;

  return (
    <div className="nectar-auth-bg min-h-dvh sm:min-h-[88dvh] sm:rounded-[28px] flex flex-col items-center justify-center px-4 py-6 sm:px-5 sm:py-8 header-safe-top sheet-safe-bottom">
      <div className="w-full max-w-md bg-white/95 sm:bg-white/90 backdrop-blur-md rounded-[24px] sm:rounded-[28px] border border-[#E2E2E2] shadow-[0_14px_36px_rgba(24,23,37,0.06)] p-5 sm:p-8">
        <div className="flex justify-center mb-5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[18px] sm:rounded-[20px] bg-[#53B175] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(83,177,117,0.32)]">
            {mode === 'forgot' ? (
              <KeyRound className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.4} />
            ) : (
              <ShoppingCart className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.4} />
            )}
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-[23px] sm:text-[26px] font-extrabold text-[#181725] leading-tight">
            {mode === 'login' && 'Masuk ke MyKasir'}
            {mode === 'register' && 'Daftar Akun Baru'}
            {mode === 'forgot' && 'Lupa PIN'}
          </h1>
          <p className="text-[14px] sm:text-[15px] font-medium text-[#7C7C7C] mt-1">
            {mode === 'login' && 'Masukkan Nomor HP dan PIN 6 angka Anda'}
            {mode === 'register' && 'Gratis coba 14 hari untuk kelola kasir UMKM Anda'}
            {mode === 'forgot' && 'Buat PIN baru, lalu verifikasi kepemilikan akun dengan Google'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
            {error}
          </div>
        )}

        {mode === 'forgot' ? (
          <div className="space-y-5">
            {googleEnabled ? (
              <>
                <PinInput label="PIN Baru (6 Angka)" value={newPin} onChange={setNewPin} />
                <PinInput label="Ulangi PIN Baru" value={confirmPin} onChange={setConfirmPin} />
                {confirmPin.length === 6 && newPin !== confirmPin && (
                  <p className="text-xs font-semibold text-rose-600 -mt-3">PIN konfirmasi belum sama.</p>
                )}

                <div className={resetPinReady ? '' : 'opacity-40 pointer-events-none'}>
                  <GoogleButton text="continue_with" onCredential={handleResetWithGoogle} />
                </div>
                <p className="text-xs text-[#7C7C7C] text-center">
                  Hanya bisa untuk akun yang sudah terhubung dengan Google (email yang sama).
                </p>
                {loading && (
                  <p className="text-sm font-semibold text-[#53B175] text-center">Memproses...</p>
                )}
              </>
            ) : (
              <p className="text-sm font-medium text-[#7C7C7C] bg-[#F2F3F2] rounded-[14px] p-4">
                Reset PIN lewat Google belum diaktifkan. Silakan hubungi admin MyKasir untuk mengatur ulang PIN Anda.
              </p>
            )}

            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] text-sm font-bold text-[#181725]"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke halaman Masuk
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-5">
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
                    placeholder="Contoh: Ibu Siti"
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

              <div>
                <PinInput
                  label="PIN Keamanan (6 Angka)"
                  value={pin}
                  onChange={setPin}
                  hint={mode === 'register' ? 'PIN ini juga dipakai untuk membuka menu Pengaturan QRIS.' : null}
                />
                {mode === 'login' && (
                  <div className="flex justify-end mt-1.5">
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
                className="w-full h-[54px] sm:h-[60px] bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-60 text-[#FFF9FF] font-bold text-[16px] sm:text-[18px] rounded-[16px] sm:rounded-[19px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] transition"
              >
                {loading ? 'Memproses...' : mode === 'register' ? 'Daftar & Mulai Jualan' : 'Masuk'}
              </button>
            </form>

            {googleEnabled && (
              <>
                <Divider />
                <GoogleButton
                  key={mode}
                  text={mode === 'register' ? 'signup_with' : 'signin_with'}
                  onCredential={handleGoogle}
                />
              </>
            )}

            <div className="mt-6 text-center text-[14px] font-semibold text-[#181725]">
              {mode === 'login' ? 'Belum punya akun? ' : 'Sudah punya akun? '}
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
