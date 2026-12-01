-- Migrasi: (1) About me & Gambar Hero, (2) urutan tampil artikel (drag & drop)
-- Jalankan SEKALI di Supabase Dashboard → SQL Editor → New query → Run.
-- Aman diulang: kolom memakai IF NOT EXISTS, backfill hanya mengisi yang masih 0.

-- 1) Pengaturan situs: About me & gambar Hero
alter table public.site_settings
  add column if not exists "aboutText" text,
  add column if not exists "heroImageUrl" text;

-- 2) Urutan artikel (drag & drop di /admin/articles)
alter table public.articles
  add column if not exists "sortOrder" integer not null default 0;

-- Backfill: artikel lama diurutkan sesuai tampilan sekarang (terbaru di atas),
-- supaya hasil drag langsung konsisten dengan daftar yang sedang terlihat.
with ranked as (
  select id, row_number() over (order by "createdAt" desc) as rn
  from public.articles
  where "sortOrder" = 0
)
update public.articles a
set "sortOrder" = r.rn
from ranked r
where a.id = r.id;

-- Cek hasilnya:
-- select id, "aboutText", "heroImageUrl" from public.site_settings;
-- select "sortOrder", title from public.articles order by "sortOrder" limit 10;
