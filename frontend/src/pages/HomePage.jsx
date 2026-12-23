import { useState, useEffect } from 'react';
import { Store, Plus, ChevronRight, Loader2 } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { api } from '../lib/api';
import { hapticTap, hapticSuccess } from '../lib/haptics';

export default function HomePage({ user, onSelectShop, showToast }) {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadShops() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getShops();
      setShops(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShops();
  }, []);

  async function handleCreateShop(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    setError('');
    try {
      await api.createShop(newName.trim());
      hapticSuccess();
      showToast(`Toko "${newName.trim()}" berhasil dibuat!`);
      setNewName('');
      setShowAdd(false);
      await loadShops();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Banner Selamat Datang */}
      <div className="bg-gradient-to-br from-[#53B175]/15 via-[#53B175]/8 to-[#F8A44C]/12 border border-[#53B175]/35 rounded-[22px] p-5 sm:p-6 text-center">
        <h2 className="text-[22px] sm:text-2xl font-extrabold text-[#181725]">
          Halo, {user?.name}!
        </h2>
        <p className="text-[#7C7C7C] text-sm sm:text-[15px] font-medium mt-1 mb-5">
          Pilih toko Anda di bawah untuk mulai berjualan, atau buat toko baru.
        </p>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            setShowAdd(true);
          }}
          className="inline-flex items-center justify-center gap-2 bg-[#53B175] hover:bg-[#489E67] active:scale-95 text-white font-bold text-base px-6 py-4 rounded-[19px] shadow-[0_10px_22px_rgba(83,177,117,0.3)] transition"
        >
          <Plus className="w-5 h-5" strokeWidth={2.8} />
          Buat Toko Baru
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-[15px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
          {error}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-[19px] font-bold text-[#181725]">Daftar Toko Anda</h3>
          <span className="text-sm font-semibold text-[#53B175]">{shops.length} toko</span>
        </div>

        {loading ? (
          <div className="bg-white rounded-[18px] border border-[#E2E2E2] p-10 text-center text-[#7C7C7C]">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-[#53B175]" />
            Memuat daftar toko...
          </div>
        ) : shops.length === 0 ? (
          <div className="bg-white rounded-[18px] border border-dashed border-[#E2E2E2] p-10 text-center">
            <Store className="w-12 h-12 text-[#7C7C7C]/50 mx-auto mb-2" />
            <p className="text-lg font-bold text-[#181725]">Belum ada toko</p>
            <p className="text-sm text-[#7C7C7C] mt-1">
              Tekan tombol &ldquo;Buat Toko Baru&rdquo; di atas untuk memulai.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {shops.map((shop) => (
              <button
                key={shop.id}
                type="button"
                onClick={() => {
                  hapticTap();
                  onSelectShop(shop);
                }}
                className="text-left bg-white rounded-[18px] border border-[#E2E2E2] hover:border-[#53B175] p-4 flex items-center justify-between gap-3 shadow-[0_6px_18px_rgba(24,23,37,0.03)] active:scale-[0.98] transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-[16px] bg-[#53B175]/12 border border-[#53B175]/35 text-[#53B175] flex items-center justify-center shrink-0">
                    <Store className="w-7 h-7" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-[17px] font-bold text-[#181725] truncate">{shop.name}</h4>
                    <p className="text-xs font-medium text-[#7C7C7C] mt-0.5">
                      Ketuk untuk buka kasir • ID #{shop.id}
                    </p>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-[15px] bg-[#53B175] text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(83,177,117,0.25)]">
                  <ChevronRight className="w-6 h-6" strokeWidth={2.5} />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Sheet Buat Toko Baru */}
      <BottomSheet
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Buat Toko Baru"
        subtitle="Masukkan nama warung atau usaha Anda"
      >
        <form onSubmit={handleCreateShop} className="space-y-4 pb-2">
          <input
            type="text"
            required
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Contoh: Warung Bu Siti"
            className="w-full px-4 py-4 text-base font-semibold text-[#181725] bg-[#F2F3F2] rounded-[16px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full h-[58px] bg-[#53B175] hover:bg-[#489E67] disabled:opacity-50 text-white font-bold text-base rounded-[19px] shadow-[0_8px_20px_rgba(83,177,117,0.3)] transition"
          >
            {saving ? 'Menyimpan...' : 'Simpan Toko'}
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
