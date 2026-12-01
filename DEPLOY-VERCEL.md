# Deploy ke Vercel — Peredam Mobil Jakarta

Paket ini sudah siap deploy. Yang perlu disiapkan hanya environment variables.

## 1. Ekstrak & install (opsional, untuk tes lokal)

```bash
unzip peredammobil-vercel.zip -d peredammobil
cd peredammobil
npm install
npm run dev
```

## 2. Deploy

### Opsi A — Vercel CLI (paling cepat)

```bash
npm i -g vercel
cd peredammobil
vercel          # preview
vercel --prod   # produksi
```

### Opsi B — GitHub + Import

1. Push folder ini ke repo GitHub (tanpa `node_modules`, `.next`, `.env`).
2. Vercel → **Add New → Project** → import repo.
3. Framework terdeteksi otomatis **Next.js**. Build command: `npm run build`. Biarkan default.
4. Tambahkan environment variables (bagian 3), lalu **Deploy**.

## 3. Environment Variables (WAJIB diisi di Vercel)

Project Settings → Environment Variables. Centang Production + Preview + Development.

| Variable | Keterangan |
|---|---|
| `SUPABASE_URL` | URL project Supabase (server-side) |
| `SUPABASE_SECRET_KEY` | Service role key Supabase (rahasia) |
| `NEXT_PUBLIC_SUPABASE_URL` | URL Supabase untuk client |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable/anon key Supabase |
| `ADMIN_EMAIL` | Email login admin |
| `ADMIN_PASSWORD` | Password login admin |
| `ADMIN_SESSION_SECRET` | String acak min. 16 karakter (buat: `openssl rand -hex 32`) |
| `NEXT_PUBLIC_GA_ID` | Opsional — Google Analytics 4 |

Tanpa `SUPABASE_URL` + `SUPABASE_SECRET_KEY`, situs tetap jalan membaca
`data/backup-sqlite.json` (read-only), tapi CMS tidak bisa menyimpan perubahan.
Tanpa `ADMIN_EMAIL` + `ADMIN_PASSWORD` + `ADMIN_SESSION_SECRET`, login admin tidak bisa dipakai.

> Jangan commit file `.env`. Isi nilainya hanya di dashboard Vercel.

## 3b. Migrasi database (SEKALI, wajib untuk Hero & About Me + urutan artikel)

Bisa langsung dari CMS: **Pengaturan Situs** menampilkan kotak peringatan berisi
SQL + tombol **Salin SQL** dan **Buka SQL Editor** (aktif bila
`NEXT_PUBLIC_SUPABASE_URL` di-set). Tempel di Supabase **SQL Editor** → **Run**.

Isi lengkapnya juga ada di `supabase/migrations/2026-12-01-about-hero-dan-urutan.sql`:

```sql
alter table public.site_settings
  add column if not exists "aboutText" text,
  add column if not exists "heroImageUrl" text;

alter table public.articles
  add column if not exists "sortOrder" integer not null default 0;

with ranked as (
  select id, row_number() over (order by "createdAt" desc) as rn
  from public.articles
  where "sortOrder" = 0
)
update public.articles a set "sortOrder" = r.rn from ranked r where a.id = r.id;
```

Aman diulang. Tanpa langkah ini, halaman **Pengaturan Situs** tetap terbuka
namun tombol Simpan akan menolak dengan pesan agar migrasi dijalankan, dan
drag & drop urutan artikel belum bisa menyimpan.

## 4. Setelah deploy — checklist

- [ ] Landing page `/` — section **"Jenis Bahan Peredam & Fungsinya"** tampil dengan 4 kartu
      (Butyl, Absorber, Spant, Nex). Datanya sudah ada di database.
- [ ] `/admin` → login dengan `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- [ ] Sidebar **Konten → Jenis Bahan** terbuka, 4 bahan muncul di tabel.
- [ ] Coba "Tambah Bahan" → simpan → cek landing page berubah.
- [ ] **Daftar Artikel**: geser ikon grip di kiri baris untuk mengubah urutan tampil
      (drag & drop; aktif saat tanpa pencarian/filter dan urutan "Urutan tampil").
- [ ] **Pengaturan Situs → About Me & Gambar Hero**: isi teks About me, ganti gambar hero
      (upload → pratinjau → Simpan), lalu cek landing page berubah.
- [ ] **Jenis Bahan** masih kosong (sudah dikosongkan) — isi sendiri: tombol **Tambah Bahan**
      membuka halaman form (sama seperti Paket Layanan) → nama, fungsi, **pilih gambar
      (pratinjau tampil dulu, baru klik Unggah Gambar)**, alt text → Simpan & Aktifkan.
      Urutan tampil diatur dengan **drag & drop** ikon grip di tabel daftar bahan (tidak ada
      lagi field angka "Urutan Tampil").
- [ ] `/berita` (portal) dan `/admin/articles` tetap normal.

## 5. Catatan build

- `next.config.ts` memakai `output: 'standalone'` **hanya saat bukan Vercel**.
  Di Vercel output standalone dimatikan otomatis (dideteksi dari env `VERCEL`).
- Untuk self-host VPS, build dengan `npm run build:vps` lalu jalankan `npm start`.
- `typescript.ignoreBuildErrors: true` sudah ada di config asli, jadi build tidak
  berhenti karena error tipe lama yang tidak berhubungan.

## 6. Yang berubah di versi ini

Lihat `CHANGES-jenis-bahan.md` — fitur "Jenis Bahan" yang bisa dikelola dari CMS,
memakai tabel `products` kategori `Material` (tanpa perubahan skema database).
