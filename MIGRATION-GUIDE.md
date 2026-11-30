# Panduan Migrasi: Supabase → SQLite + Vercel Deploy

## Arsitektur

```
┌─────────────────────────────────────────────────────────┐
│  Vercel (Next.js app)                                   │
│                                                         │
│  Database:                                              │
│    Local dev  → SQLite file (db/custom.db)              │
│    Vercel     → Turso (libSQL, SQLite-compatible edge)  │
│                                                         │
│  Image storage:                                         │
│    Local assets (public/) → Vercel CDN                  │
│    Dynamic images         → Cloudinary / Vercel Blob    │
└─────────────────────────────────────────────────────────┘
```

## Kenapa SQLite biasa TIDAK bisa di Vercel?

Vercel serverless = **filesystem ephemeral** (read-only saat runtime).
SQLite file (`db/custom.db`) bisa di-READ tapi TIDAK bisa di-WRITE
di Vercel. Solusi: **Turso** (libSQL) — SQLite yang jalan via HTTP,
support read + write di serverless.

---

## Bagian 1: Database (SQLite → Turso)

### Local Dev (SUDAH BERFUNGSI)

```bash
# 1. Create tables dari Prisma schema
bun run db:push

# 2. Seed data dari backup-sqlite.json
bun run seed:sqlite

# 3. Verify
ls -la db/custom.db   # 143KB
```

Hasil: 4 categories, 27 tags, 40 articles, 4 products, 10 faqs, 11 comments, 1 siteSettings.

### Vercel Production: Turso Setup

1. **Buat Turso account** (free, 500 DB):
   ```bash
   # Install Turso CLI
   curl -sSfL https://get.tur.so/install.sh | bash

   # Login + buat database
   turso auth login
   turso db create peredammobil --location sin

   # Get connection string + token
   turso db show peredammobil --url
   # → libsql://peredammobil-xxx.turso.io

   turso db tokens create peredammobil
   # → eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9...
   ```

2. **Set env vars di Vercel** (Project Settings → Environment Variables):
   ```
   DATABASE_URL=libsql://peredammobil-xxx.turso.io
   TURSO_AUTH_TOKEN=eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9...
   ```

3. **Push schema + seed ke Turso**:
   ```bash
   DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." bun run db:push
   DATABASE_URL="libsql://..." bun run seed:sqlite
   ```

4. **Install Turso adapter** (untuk Prisma connect ke libSQL):
   ```bash
   bun add @prisma/adapter-libsql @libsql/client
   ```

5. **Update PrismaClient** di `src/lib/db.ts` (gunakan adapter):
   ```typescript
   import { PrismaClient } from '@prisma/client'
   import { PrismaLibSQL } from '@prisma/adapter-libsql'
   import { createClient } from '@libsql/client'

   const libsql = createClient({
     url: process.env.DATABASE_URL!,
     authToken: process.env.TURSO_AUTH_TOKEN,
   })
   const adapter = new PrismaLibSQL(libsql)
   const prisma = new PrismaClient({ adapter })
   ```

### Alternatif: JSON Fallback (READ-ONLY, no Turso)

Kalau mau simpel tanpa Turso, app SUDAH bisa jalan di Vercel pakai
`data/backup-sqlite.json` sebagai database (read-only):
- 40 articles + 4 products tampil ✓
- Admin write TIDAK jalan (JSON read-only)
- Images tetap load dari Supabase Storage (public CDN)

Cukup set Supabase env vars di Vercel → app pakai Supabase.
Atau kosongkan → app fallback ke JSON.

---

## Bagian 2: Image Storage

Ada 2 jenis gambar:

### A. Static Assets (`public/` folder)
```
public/
├── og-default.jpg              ← OG thumbnail
├── hero-peredam-mobil-jakarta.png
├── favicon.ico, icon-192/512.png
├── landing-img/*.png           ← Section 3 & 4 images
└── logo.svg
```
**Tidak perlu migrasi** — di-deploy langsung ke Vercel CDN. Akses via `/og-default.jpg`, dll.

### B. Dynamic Images (database-referenced)

Saat ini di **Supabase Storage** (3 bucket public):
- `articles-featured/` — 40 article thumbnails
- `site-assets/` — 4 product images + landing images
- `articles-inline/` — inline article images

URL format: `https://dxtxpobdnskdfqmlskyv.supabase.co/storage/v1/object/public/{bucket}/{file}`

### Opsi Image Storage (pilih salah satu):

#### Opsi 1: Cloudinary (RECOMMENDED — free tier + optimization)
```
Free tier: 25 credits/month (~25GB storage + bandwidth)
Fitur: auto-resize, format conversion (webp/avif), CDN global
```

Setup:
1. Daftar https://cloudinary.com (free)
2. Get: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
3. Install: `bun add next-cloudinary`
4. Set env vars di Vercel:
   ```
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=xxx
   CLOUDINARY_API_SECRET=xxx
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your-cloud-name
   ```
5. Upload script: `bun run scripts/export-images.ts` (download dari Supabase)
   lalu re-upload ke Cloudinary via API/bulk upload
6. Update image URLs di DB: Supabase URL → Cloudinary URL

Upload code (untuk admin form):
```typescript
import { v2 as cloudinary } from 'cloudinary'
await cloudinary.uploader.upload(file.path, {
  folder: 'peredammobil/articles-featured',
  transformation: [{ width: 800, height: 600, crop: 'fill' }],
})
// returns: secure_url → simpan ke DB
```

#### Opsi 2: Vercel Blob (simpel, native integration)
```
Free: 1GB on Hobby, 1TB on Pro
Paket: @vercel/blob
```

Setup:
1. Vercel Dashboard → Storage → Create Blob Store
2. Get `BLOB_READ_WRITE_TOKEN`
3. Install: `bun add @vercel/blob`
4. Upload code:
```typescript
import { put } from '@vercel/blob'
const { url } = await put('articles/image.jpg', file, {
  access: 'public',
  token: process.env.BLOB_READ_WRITE_TOKEN,
})
// url → https://xxx.public.blob.vercel-storage.com/articles/image.jpg
```

#### Opsi 3: Keep Supabase Storage (no migration needed)
Kalau mau simpel, gambar tetap di Supabase Storage (sudah public,
accessible tanpa credentials). Hanya database yang migrate ke SQLite/Turso.

Pros: no image migration needed
Cons: tetap dependent pada Supabase account

---

## Bagian 3: Migration Steps (Urutan)

### Step 1: Export images dari Supabase (kalau mau pindah storage)
```bash
bun run export-images
# → exported-images/ folder + manifest.json
```

### Step 2: Re-upload images ke storage baru
- Cloudinary: bulk upload via dashboard atau API
- Vercel Blob: `bun run scripts/upload-to-vercel-blob.ts`

### Step 3: Update image URLs di database
Pakai manifest.json untuk mapping old URL → new URL:
```bash
bun run scripts/migrate-image-urls.ts  # (buat script ini)
```

### Step 4: Push ke GitHub
```bash
git add -A
git commit -m "feat: migrate to SQLite/Turso + image storage"
git push origin main
```

### Step 5: Vercel deploy
1. Connect GitHub repo ke Vercel
2. Set env vars (DATABASE_URL, TURSO_AUTH_TOKEN, image storage keys)
3. Deploy → auto-build

---

## File Migration yang Sudah Dibuat

```
prisma/
└── schema.prisma          ← Schema lengkap (9 models, SQLite-compatible)

scripts/
├── seed-sqlite.ts         ← Import backup-sqlite.json → SQLite
└── export-images.ts       ← Download Supabase Storage → local folder

data/
└── backup-sqlite.json     ← Source data (40 articles, 4 products, dll)

db/
└── custom.db              ← SQLite database file (143KB, seeded)
```

## Quick Commands

```bash
# Local dev
bun run db:push            # create tables
bun run seed:sqlite        # seed data
bun run dev                # start dev server

# Image export (dari Supabase)
bun run export-images      # download all images + manifest.json

# Turso (Vercel production)
turso db create peredammobil
turso db show peredammobil --url
DATABASE_URL="libsql://..." bun run db:push
DATABASE_URL="libsql://..." bun run seed:sqlite
```
