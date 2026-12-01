# Update: Section "Jenis Bahan Peredam & Fungsinya" jadi bisa dikelola dari CMS

## Akar masalah
Section ini ada di `src/components/landing/education.tsx`, tapi isinya **hardcoded** dan sudah
dikosongkan (empty state "Belum ada konten jenis bahan"). Tidak ada model/tabel maupun halaman
admin untuk mengelola datanya — itulah sebabnya tidak muncul di CMS.

## Solusi
Tidak perlu tabel baru. Tabel `products` sudah punya kategori **"Material"**
(lihat `src/lib/types.ts` dan opsi kategori di `product-form.tsx`), hanya belum dipakai.
Section sekarang membaca data dari kategori tersebut.

## File yang berubah / ditambah
| File | Status | Keterangan |
|---|---|---|
| `src/components/landing/education.tsx` | diubah | Ambil data dari DB (`products` kategori `Material`, `isActive`, urut `sortOrder`), render grid 2 kolom bernomor. Empty state tetap ada. |
| `src/app/admin/(dashboard)/materials/page.tsx` | baru | Halaman CMS `/admin/materials` + statistik (total / tampil / disembunyikan). |
| `src/components/admin/materials/materials-manager.tsx` | baru | Tabel + dialog tambah/edit/hapus, toggle tampil, atur urutan. Memakai API `/api/admin/products` yang sudah ada. |
| `src/components/admin/nav.tsx` | diubah | Menu sidebar baru "Jenis Bahan" (ikon Layers) di grup Konten. |
| `src/components/admin/breadcrumb.tsx` | diubah | Label breadcrumb `materials` + `products`. |
| `data/backup-sqlite.json` | diubah | Seed 4 bahan (Butyl, Absorber, Spant, Nex) untuk data fallback lokal. |

Tidak ada perubahan skema database dan tidak ada endpoint API baru.

## Cara pakai setelah deploy
1. Buka `/admin/materials` → daftar bahan.
2. "Tambah Bahan" → isi nama + fungsi (maks 500 karakter), atur urutan, pilih status tampil.
3. Section di landing page langsung mengikuti data tersebut.

Catatan: item kategori `Material` juga terlihat di `/admin/products` (tabel yang sama),
tapi halaman `/admin/materials` yang jadi tempat resmi mengelolanya.

## Verifikasi yang sudah dilakukan
- `npm run build` → sukses (route `/admin/materials` terdaftar).
- Dev server lokal: landing `#edukasi` merender 4 kartu bernomor (Butyl, Absorber, Spant, Nex).
- Login admin lokal → `/admin/materials` HTTP 200, 4 bahan tampil di tabel.
- Data produksi: 4 bahan sudah dibuat lewat API CMS live, terlihat di `/admin/products`.

## Konten 4 bahan
Teks asli tidak bisa dipulihkan (tidak ada riwayat git di dalam zip), jadi deskripsi ditulis baru
dan bisa langsung diedit dari CMS.
