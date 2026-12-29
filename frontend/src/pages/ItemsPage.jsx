import { useState, useEffect } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Save,
  Upload,
  Loader2,
  Package,
  X,
} from 'lucide-react';
import BackBar from '../components/BackBar';
import BottomSheet from '../components/BottomSheet';
import { api } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { compressImageFile } from '../lib/image';
import { hapticTap, hapticSuccess } from '../lib/haptics';

const SATUAN_OPTIONS = [
  { value: 'pcs', label: 'Pcs / Bungkus / Buah' },
  { value: 'kg', label: 'Kilogram (Kg)' },
  { value: 'liter', label: 'Liter (L)' },
  { value: 'porsi', label: 'Porsi' },
  { value: 'ikat', label: 'Ikat' },
];

export default function ItemsPage({ shop, onBack, showToast, askConfirm }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [nama, setNama] = useState('');
  const [harga, setHarga] = useState('');
  const [satuan, setSatuan] = useState('pcs');
  const [gambar, setGambar] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadItems() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getItems(shop.id);
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, [shop.id]);

  function openAddSheet() {
    hapticTap();
    setEditId(null);
    setNama('');
    setHarga('');
    setSatuan('pcs');
    setGambar('');
    setFormOpen(true);
  }

  function startEdit(item) {
    hapticTap();
    setEditId(item.id);
    setNama(item.nama);
    setHarga(String(item.harga));
    setSatuan(item.satuan || 'pcs');
    setGambar(item.gambar || '');
    setFormOpen(true);
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Format file harus berupa foto/gambar.', 'error');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      setGambar(dataUrl);
    } catch {
      showToast('Gagal memproses foto barang.', 'error');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        shopId: shop.id,
        nama: nama.trim(),
        harga: parseInt(harga, 10) || 0,
        satuan,
        gambar: gambar || null,
      };

      if (editId) {
        await api.updateItem(editId, payload);
        showToast('Barang berhasil diperbarui!');
      } else {
        await api.createItem(payload);
        showToast('Barang baru ditambahkan!');
      }

      hapticSuccess();
      setFormOpen(false);
      await loadItems();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(item) {
    askConfirm({
      title: 'Hapus Barang?',
      message: `Barang "${item.nama}" akan dihapus permanen dari toko ini.`,
      confirmLabel: 'Ya, Hapus',
      danger: true,
      onConfirm: async () => {
        try {
          await api.deleteItem(item.id);
          showToast('Barang dihapus.', 'info');
          await loadItems();
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  }

  const filtered = items.filter((item) =>
    item.nama.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-3 sm:space-y-4 pb-24">
      <BackBar
        title={`Barang (${filtered.length})`}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={openAddSheet}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] bg-[#53B175] hover:bg-[#489E67] active:scale-95 text-white font-bold text-sm px-4 rounded-full shadow-[0_6px_14px_rgba(83,177,117,0.3)] transition"
          >
            <Plus className="w-4 h-4" strokeWidth={2.8} />
            Tambah
          </button>
        }
      />

      {error && (
        <div className="p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm">
          {error}
        </div>
      )}

      {/* Sticky Search Bar di HP */}
      <div className="sticky top-[58px] sm:static z-20 bg-[#FCFCFC]/95 backdrop-blur-sm py-2 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 sm:py-0">
        <div className="relative">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#181725]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama barang..."
            className="w-full h-[46px] sm:h-[50px] pl-10 sm:pl-12 pr-10 text-[15px] sm:text-base font-semibold text-[#181725] bg-[#F2F3F2] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#53B175]/40 placeholder:text-[#7C7C7C]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Hapus pencarian"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#7C7C7C] rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Grid Daftar Barang */}
      {loading ? (
        <div className="bg-white rounded-[18px] border border-[#E2E2E2] py-12 text-center text-[#7C7C7C]">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-[#53B175]" />
          Memuat barang...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-[18px] border border-dashed border-[#E2E2E2] py-12 px-4 text-center text-[#7C7C7C]">
          <Package className="w-12 h-12 mx-auto mb-2 text-[#7C7C7C]/40" />
          <p className="font-bold text-[#181725]">Belum ada barang.</p>
          <p className="text-sm mt-1 mb-4">
            Tekan tombol &ldquo;+ Tambah&rdquo; untuk memasukkan barang dagangan Anda.
          </p>
          <button
            type="button"
            onClick={openAddSheet}
            className="inline-flex items-center gap-1.5 bg-[#53B175] text-white font-bold text-sm px-5 py-3 rounded-full shadow"
          >
            <Plus className="w-4 h-4" />
            Tambah Barang Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-[15px] border border-[#E2E2E2] p-2.5 sm:p-3 flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(24,23,37,0.03)]"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[12px] bg-[#F6F7F6] overflow-hidden border border-[#E2E2E2]/70 shrink-0">
                  <img
                    src={item.gambar || '/placeholder.svg'}
                    alt={item.nama}
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder.svg';
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[#181725] text-[14px] sm:text-[15px] leading-snug truncate">
                    {item.nama}
                  </div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-[#53B175] font-extrabold text-[14px] sm:text-[15px] tabular-nums">
                      {formatRupiah(item.harga)}
                    </span>
                    <span className="text-xs font-medium text-[#7C7C7C]">
                      / {item.satuan}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  aria-label={`Ubah ${item.nama}`}
                  className="inline-flex items-center justify-center w-10 h-10 sm:w-auto sm:px-3 sm:gap-1 rounded-[12px] bg-[#F8A44C]/15 active:scale-95 text-[#B46414] font-bold text-xs transition"
                >
                  <Pencil className="w-4 h-4" />
                  <span className="hidden sm:inline">Ubah</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  aria-label={`Hapus ${item.nama}`}
                  className="inline-flex items-center justify-center w-10 h-10 sm:w-auto sm:px-3 sm:gap-1 rounded-[12px] bg-rose-50 active:scale-95 text-rose-700 font-bold text-xs transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Hapus</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* BottomSheet Tambah / Edit Barang */}
      <BottomSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editId ? 'Ubah Barang' : 'Tambah Barang Baru'}
        subtitle={shop.name}
        footer={
          <button
            type="submit"
            form="item-sheet-form"
            disabled={saving}
            className={`w-full h-[56px] inline-flex items-center justify-center gap-2 rounded-[18px] font-bold text-base text-white shadow transition ${
              editId
                ? 'bg-[#F8A44C] hover:bg-[#e5923a]'
                : 'bg-[#53B175] hover:bg-[#489E67]'
            }`}
          >
            <Save className="w-5 h-5" />
            {saving ? 'Menyimpan...' : editId ? 'Simpan Perubahan' : 'Simpan Barang'}
          </button>
        }
      >
        <form id="item-sheet-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#7C7C7C] mb-1.5">
              Nama Barang <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Beras Ramos 5kg"
              className="w-full px-3.5 py-2.5 text-base font-medium text-[#181725] bg-[#F2F3F2] rounded-[14px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#7C7C7C] mb-1.5">
                Harga Jual (Rp) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                required
                value={harga}
                onChange={(e) => setHarga(e.target.value)}
                placeholder="15000"
                className="w-full px-4 py-3 text-base font-medium text-[#181725] bg-[#F2F3F2] rounded-[15px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none transition"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#7C7C7C] mb-1.5">Satuan</label>
              <select
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                className="w-full px-3.5 py-3 text-base font-medium text-[#181725] bg-[#F2F3F2] rounded-[15px] border border-transparent focus:border-[#53B175] focus:bg-white focus:outline-none transition"
              >
                {SATUAN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3.5 bg-[#F2F3F2]/70 rounded-[15px] p-3">
            <img
              src={gambar || '/placeholder.svg'}
              alt="Preview barang"
              onError={(e) => {
                e.currentTarget.src = '/placeholder.svg';
              }}
              className="w-16 h-16 rounded-[13px] object-cover border border-[#E2E2E2] bg-white shrink-0"
            />
            <div className="flex-1 min-w-0">
              <label className="inline-flex items-center gap-2 bg-white text-[#53B175] border border-[#53B175]/40 font-bold text-sm px-3.5 py-2 rounded-[12px] cursor-pointer">
                <Upload className="w-4 h-4" />
                {gambar ? 'Ganti Foto' : 'Pilih Foto'}
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
              <p className="text-xs text-[#7C7C7C] mt-1">Otomatis dikompres agar ringan.</p>
            </div>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
