-- Migrasi: kolom Hero & About me untuk Pengaturan Situs
-- Jalankan SEKALI di Supabase Dashboard → SQL Editor → New query → Run.
-- Aman diulang (IF NOT EXISTS).

alter table public.site_settings
  add column if not exists "aboutText" text,
  add column if not exists "heroImageUrl" text;

-- Cek hasilnya:
-- select id, "aboutText", "heroImageUrl" from public.site_settings;
