import { useState, useEffect } from 'react';
import { ShieldCheck, KeyRound, Copy, Check, Wifi, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { getDeviceInfo, formatShortDeviceId } from '../lib/device';
import { hapticTap, hapticSuccess } from '../lib/haptics';

export default function ActivatePage({ onActivated }) {
  const [code, setCode] = useState('');
  const [deviceInfo, setDeviceInfo] = useState({ deviceId: '', deviceName: '' });
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    getDeviceInfo().then((info) => {
      if (mounted) setDeviceInfo(info);
    });
    return () => {
      mounted = false;
    };
  }, []);

  function handleCodeChange(val) {
    const clean = val.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
    setCode(clean);
    if (error) setError('');
  }

  async function handleCopyDevice() {
    hapticTap();
    if (!deviceInfo.deviceId) return;
    try {
      await navigator.clipboard.writeText(formatShortDeviceId(deviceInfo.deviceId));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Abaikan jika clipboard diblokir
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length < 6) {
      setError('Masukkan kode lisensi yang valid (contoh: MK-XXXX-XXXX).');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const license = await api.activateLicense(trimmed);
      hapticSuccess();
      onActivated(license);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const shortId = formatShortDeviceId(deviceInfo.deviceId);

  return (
    <div className="nectar-auth-bg min-h-dvh sm:min-h-[88dvh] sm:rounded-[28px] flex flex-col items-center justify-center px-4 py-6 sm:px-5 sm:py-8 header-safe-top sheet-safe-bottom">
      <div className="w-full max-w-md bg-white/95 sm:bg-white/90 backdrop-blur-md rounded-[24px] sm:rounded-[28px] border border-[#E2E2E2] shadow-[0_14px_36px_rgba(24,23,37,0.06)] p-5 sm:p-8">
        <div className="flex justify-center mb-5">
          <div className="w-15 h-15 sm:w-16 sm:h-16 rounded-[20px] bg-[#53B175] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(83,177,117,0.32)]">
            <ShieldCheck className="w-8 h-8" strokeWidth={2.3} />
          </div>
        </div>

        <div className="text-center mb-6">
          <h1 className="text-[22px] sm:text-[25px] font-extrabold text-[#181725] leading-tight">
            Aktivasi MyKasir Pro
          </h1>
          <p className="text-[13.5px] sm:text-[14.5px] font-medium text-[#7C7C7C] mt-1.5 leading-relaxed">
            Masukkan <strong>Kode Lisensi</strong> dari pembelian Anda. Aktivasi hanya butuh internet 1×, setelah itu aplikasi berjalan <strong>100% offline selamanya</strong>.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#7C7C7C] mb-1.5">
              Kode Lisensi Pembelian
            </label>
            <div className="relative">
              <KeyRound className="w-[18px] h-[18px] text-[#7C7C7C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                placeholder="MK-XXXX-XXXX"
                className="w-full h-13 pl-11 pr-3.5 font-mono text-[17px] tracking-widest font-extrabold text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none placeholder:text-[#7C7C7C]/50 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || code.trim().length < 6}
            className="w-full h-[54px] sm:h-[58px] bg-[#53B175] hover:bg-[#489E67] active:scale-[0.98] disabled:opacity-55 text-white font-bold text-[16px] rounded-[16px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] inline-flex items-center justify-center gap-2 transition"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Memverifikasi Kode...
              </>
            ) : (
              'Aktifkan Aplikasi'
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#E2E2E2] space-y-2.5">
          <div className="flex items-center justify-between gap-2 bg-[#F2F3F2] rounded-[12px] px-3 py-2">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#7C7C7C]">
                ID Perangkat
              </div>
              <div className="text-xs font-mono font-extrabold text-[#181725] truncate">
                {shortId}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyDevice}
              className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-[10px] bg-white border border-[#E2E2E2] text-xs font-bold text-[#181725] active:scale-95 transition shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#53B175]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Disalin' : 'Salin'}
            </button>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[#7C7C7C] text-center">
            <Wifi className="w-3.5 h-3.5 text-[#53B175] shrink-0" />
            1 kode berlaku untuk 1 perangkat (dapat di-reset admin jika ganti HP).
          </p>
        </div>
      </div>
    </div>
  );
}
