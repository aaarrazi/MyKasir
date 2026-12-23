import { useState } from 'react';
import { Lock, Save, Trash2, Upload, QrCode } from 'lucide-react';
import BackBar from '../components/BackBar';
import { api } from '../lib/api';
import { compressImageFile } from '../lib/image';
import { hapticTap, hapticSuccess } from '../lib/haptics';

export default function QrisPage({ shop, onBack, showToast, askConfirm }) {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleUnlock(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.verifyPin(pin);
      const data = await api.getQris(shop.id);
      setUrl(data.url || '');
      hapticSuccess();
      setUnlocked(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Format file harus berupa gambar (PNG/JPG).', 'error');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, 700, 700, 0.85);
      setUrl(dataUrl);
      setError('');
    } catch {
      showToast('Gagal membaca file gambar.', 'error');
    }
  }

  async function handleSave() {
    if (!url.trim()) {
      showToast('Pilih foto QRIS atau masukkan link gambar terlebih dahulu.', 'error');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await api.saveQris(shop.id, url.trim());
      setUrl(res.url || url);
      hapticSuccess();
      showToast('Gambar QRIS berhasil disimpan!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    askConfirm({
      title: 'Hapus Gambar QRIS?',
      message: 'Pembeli tidak akan bisa scan QRIS hingga Anda mengunggah gambar baru.',
      confirmLabel: 'Ya, Hapus',
      danger: true,
      onConfirm: async () => {
        setSaving(true);
        try {
          await api.deleteQris(shop.id);
          setUrl('');
          showToast('Gambar QRIS dihapus.', 'info');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          setSaving(false);
        }
      },
    });
  }

  return (
    <div className="pb-28">
      <BackBar title="Pengaturan QRIS Toko" onBack={onBack} />

      {!unlocked ? (
        <div className="max-w-md mx-auto bg-white rounded-[24px] border border-[#E2E2E2] shadow-[0_6px_18px_rgba(24,23,37,0.04)] p-6">
          <div className="text-center mb-5">
            <div className="w-14 h-14 rounded-[18px] bg-[#F7A593]/25 text-[#E86F58] flex items-center justify-center mx-auto mb-3">
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-extrabold text-[#181725]">Keamanan Pemilik Toko</h3>
            <p className="text-[#7C7C7C] text-sm mt-1">
              Masukkan PIN 6 angka akun Anda untuk mengubah gambar QRIS.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full text-center py-4 text-2xl tracking-[0.5em] font-extrabold text-[#181725] bg-[#F2F3F2] rounded-[15px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || pin.length !== 6}
              className="w-full h-[58px] bg-[#53B175] hover:bg-[#489E67] disabled:opacity-50 text-white font-bold text-base rounded-[19px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] transition"
            >
              {loading ? 'Memeriksa PIN...' : 'Buka Pengaturan QRIS'}
            </button>
          </form>
        </div>
      ) : (
        <div className="max-w-lg mx-auto bg-white rounded-[24px] border border-[#E2E2E2] shadow-[0_6px_18px_rgba(24,23,37,0.04)] p-6 space-y-5">
          <div className="flex items-center gap-2 text-[#181725]">
            <QrCode className="w-6 h-6 text-[#53B175]" />
            <h3 className="text-xl font-extrabold">Foto QRIS — {shop.name}</h3>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#7C7C7C] mb-2">
              Pilih Foto QRIS dari Galeri HP / Komputer:
            </label>
            <label className="flex items-center justify-center gap-2 w-full py-4 px-4 rounded-[16px] border-2 border-dashed border-[#53B175]/60 bg-[#53B175]/8 hover:bg-[#53B175]/15 text-[#2E7D4B] font-bold cursor-pointer transition">
              <Upload className="w-5 h-5" />
              Pilih Gambar QRIS
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#7C7C7C] mb-1.5">
              Atau Tempel URL Gambar QRIS:
            </label>
            <input
              type="url"
              value={url.startsWith('data:') ? '' : url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://contoh.com/qris-saya.jpg"
              className="w-full px-4 py-3 text-base text-[#181725] bg-[#F2F3F2] rounded-[15px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="bg-[#FCFCFC] border border-[#E2E2E2] rounded-[18px] p-4 text-center">
            <div className="text-xs font-bold text-[#7C7C7C] mb-2">Preview QRIS Saat Ini:</div>
            <img
              src={url || '/placeholder.svg'}
              alt="Preview QRIS"
              onError={(e) => {
                e.currentTarget.src = '/placeholder.svg';
              }}
              className="max-h-56 mx-auto rounded-[14px] border border-[#E2E2E2] bg-white p-2 object-contain"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                handleSave();
              }}
              disabled={saving}
              className="flex-1 h-[58px] inline-flex items-center justify-center gap-2 bg-[#53B175] hover:bg-[#489E67] disabled:opacity-50 text-white font-bold text-base rounded-[19px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] transition"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Menyimpan...' : 'Simpan QRIS'}
            </button>
            {url && (
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  handleDelete();
                }}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 h-[58px] rounded-[19px] bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold transition"
              >
                <Trash2 className="w-5 h-5" />
                Hapus
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
