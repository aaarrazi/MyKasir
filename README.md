  # MyKasir — Aplikasi Kasir Ramah UMKM (SaaS / PWA)

Aplikasi kasir sederhana, ramah awam, dan mobile-first untuk HP/Tablet UMKM dengan arsitektur Cloud SaaS.

## Tech Stack
- **Frontend (`frontend/`):** React 19 + Vite + Tailwind CSS v4 + PWA (`vite-plugin-pwa`)
- **Backend (`backend/`):** Node.js + Express 5 (modular) + Prisma ORM + Zod + Helmet + Rate Limit + JWT Auth (Nomor HP + PIN 6 digit)
- **Database & Storage:** PostgreSQL (Supabase) + Supabase Storage (upload foto barang & QRIS)
- **Backup Legacy (`legacy/`):** Salinan aplikasi versi awal (HTML/Bootstrap + MySQL Laragon) untuk rollback aman.

---

## Cara Setup dengan Supabase (Sekali Saja)

### 1. Isi Kredensial di `backend/.env`
Buka `backend/.env` lalu isi dari **Supabase Dashboard**:
- **Project Settings → Database → Connection string (URI):**
  - `DATABASE_URL` → URI Transaction/Session Pooler (port `6543`, akhiran `?pgbouncer=true`)
  - `DIRECT_URL` → URI Direct Connection (port `5432`)
- **Project Settings → API:**
  - `SUPABASE_URL` → Project URL
  - `SUPABASE_SERVICE_ROLE_KEY` → `service_role` secret key
- **Storage → New Bucket:**
  - Buat bucket publik bernama `mykasir-assets` (sesuai `SUPABASE_STORAGE_BUCKET`).
- Ganti `JWT_SECRET` dengan string acak minimal 32 karakter.

### 2. Push Skema Database ke Supabase
```powershell
cd backend
npx.cmd prisma db push
```

### 3. Jalankan Backend & Frontend di Lokal
Terminal 1 (Backend — port `3000`):
```powershell
cd backend
npm.cmd run dev
```

Terminal 2 (Frontend — port `5173`, bisa dibuka dari HP satu Wi-Fi):
```powershell
cd frontend
npm.cmd run dev
```

Buka **http://localhost:5173** di browser (atau alamat Network IP yang muncul di terminal dari HP/Tablet Anda).

---

## Rollback ke Versi Lama (Jika Diperlukan)
Seluruh file asli sebelum migrasi tersimpan utuh di folder `legacy/` (`legacy/backend/`, `legacy/frontend/`, `legacy/database.sql`).
