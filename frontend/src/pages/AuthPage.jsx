import { useState } from 'react';
import { ShoppingCart, Eye, EyeOff } from 'lucide-react';
import { api, setToken } from '../lib/api';

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(pin)) {
      setError('PIN harus berupa tepat 6 angka (contoh: 123456).');
      return;
    }

    setLoading(true);
    try {
      const data =
        mode === 'register'
          ? await api.register({ name: name.trim(), phone: phone.trim(), pin })
          : await api.login({ phone: phone.trim(), pin });

      setToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="nectar-auth-bg min-h-dvh sm:min-h-[88dvh] sm:rounded-[28px] flex flex-col items-center justify-center px-4 py-6 sm:px-5 sm:py-8 header-safe-top sheet-safe-bottom">
      <div className="w-full max-w-md bg-white/95 sm:bg-white/90 backdrop-blur-md rounded-[24px] sm:rounded-[28px] border border-[#E2E2E2] shadow-[0_14px_36px_rgba(24,23,37,0.06)] p-5 sm:p-8">
        {/* Brand Emblem */}
        <div className="flex justify-center mb-5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[18px] sm:rounded-[20px] bg-[#53B175] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(83,177,117,0.32)]">
            <ShoppingCart className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.4} />
          </div>
        </div>

        {/* Heading */}
        <div className="mb-6">
          <h1 className="text-[23px] sm:text-[26px] font-extrabold text-[#181725] leading-tight">
            {mode === 'login' ? 'Masuk ke MyKasir' : 'Daftar Akun Baru'}
          </h1>
          <p className="text-[14px] sm:text-[15px] font-medium text-[#7C7C7C] mt-1">
            {mode === 'login'
              ? 'Masukkan Nomor HP dan PIN 6 angka Anda'
              : 'Gratis coba 14 hari untuk kelola kasir UMKM Anda'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
            {error}
          </div>
        )}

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
                className="w-full h-12 px-3.5 text-base font-semibold text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none placeholder:text-[#7C7C7C]/60 transition"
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
              className="w-full h-12 px-3.5 text-base font-semibold text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none placeholder:text-[#7C7C7C]/60 transition"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#7C7C7C] mb-1">
              PIN Keamanan (6 Angka)
            </label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                placeholder="••••••"
                className="w-full h-12 pl-3.5 pr-12 text-[19px] tracking-[0.35em] font-bold text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none placeholder:text-[#7C7C7C]/50 transition"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#7C7C7C] hover:text-[#181725] rounded-full"
              >
                {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            <p className="text-xs text-[#7C7C7C] mt-1.5">
              PIN ini juga dipakai untuk membuka menu Pengaturan QRIS.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[54px] sm:h-[60px] bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-60 text-[#FFF9FF] font-bold text-[16px] sm:text-[18px] rounded-[16px] sm:rounded-[19px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] transition"
          >
            {loading
              ? 'Memproses...'
              : mode === 'register'
              ? 'Daftar & Mulai Jualan'
              : 'Masuk'}
          </button>
        </form>

        <div className="mt-6 text-center text-[14px] font-semibold text-[#181725]">
          {mode === 'login' ? (
            <>
              Belum punya akun?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className="text-[#53B175] hover:underline font-bold"
              >
                Daftar Baru
              </button>
            </>
          ) : (
            <>
              Sudah punya akun?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className="text-[#53B175] hover:underline font-bold"
              >
                Masuk
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
