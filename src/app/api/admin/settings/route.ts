import { NextRequest, NextResponse } from 'next/server'

import { requireAdminApi } from '@/lib/auth'
import { db } from '@/lib/db'

export const runtime = 'nodejs'

const ALLOWED_COLORS = ['amber', 'red', 'emerald', 'slate', 'zinc', 'violet', 'rose', 'cyan']

interface SettingFields {
  siteName?: unknown
  tagline?: unknown
  logoUrl?: unknown
  faviconUrl?: unknown
  contactEmail?: unknown
  contactAddress?: unknown
  contactPhone?: unknown
  socialFacebook?: unknown
  socialInstagram?: unknown
  socialYoutube?: unknown
  authorName?: unknown
  newsletterHeadline?: unknown
  newsletterSubtext?: unknown
  footerCopyright?: unknown
  aboutText?: unknown
  heroImageUrl?: unknown
  primaryColor?: unknown
  // SEO integrations
  gaMeasurementId?: unknown
  gtmId?: unknown
  verificationGoogle?: unknown
  verificationBing?: unknown
}

function asString(v: unknown, max?: number): string | undefined {
  if (typeof v !== 'string') return undefined
  const trimmed = v.trim()
  if (trimmed === '') return undefined
  return max ? trimmed.slice(0, max) : trimmed
}

function asNullableString(v: unknown, max?: number): string | null {
  const trimmed = asString(v, max)
  return trimmed ?? null
}

/**
 * GET /api/admin/settings — return SiteSetting singleton.
 * Jika belum ada di DB, upsert default (id="global") lalu return.
 */
export async function GET() {
  const session = await requireAdminApi()
  if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 })

  try {
    const setting = await db.siteSetting.upsert({
      where: { id: 'global' },
      update: {},
      create: { id: 'global' },
    })
    return NextResponse.json({ ok: true, setting })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[api/admin/settings GET]', msg)
    return NextResponse.json(
      { ok: false, message: `Gagal memuat pengaturan: ${msg.slice(0, 200)}` },
      { status: 500 },
    )
  }
}

/**
 * PUT /api/admin/settings — update semua field SiteSetting.
 * Body: partial fields. primaryColor divalidasi terhadap whitelist.
 */
export async function PUT(req: NextRequest) {
  const session = await requireAdminApi()
  if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 })

  let body: SettingFields
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, message: 'Body tidak valid.' }, { status: 400 })
  }

  const data: { [k: string]: unknown } = {}

  // Branding
  if (body.siteName !== undefined) {
    const v = asString(body.siteName, 120)
    if (!v) {
      return NextResponse.json(
        { ok: false, message: 'siteName wajib diisi.' },
        { status: 400 },
      )
    }
    data.siteName = v
  }
  if (body.tagline !== undefined) {
    data.tagline = asNullableString(body.tagline, 240) ?? ''
  }
  if (body.logoUrl !== undefined) {
    data.logoUrl = asNullableString(body.logoUrl, 500)
  }
  if (body.faviconUrl !== undefined) {
    data.faviconUrl = asNullableString(body.faviconUrl, 500)
  }
  if (body.primaryColor !== undefined) {
    const c = asString(body.primaryColor, 30)
    if (!c || !ALLOWED_COLORS.includes(c)) {
      return NextResponse.json(
        { ok: false, message: `primaryColor harus salah satu dari: ${ALLOWED_COLORS.join(', ')}.` },
        { status: 400 },
      )
    }
    data.primaryColor = c
  }

  // Kontak
  if (body.contactEmail !== undefined) {
    data.contactEmail = asNullableString(body.contactEmail, 200) ?? ''
  }
  if (body.contactAddress !== undefined) {
    data.contactAddress = asNullableString(body.contactAddress, 500) ?? ''
  }
  if (body.contactPhone !== undefined) {
    data.contactPhone = asNullableString(body.contactPhone, 50)
  }

  // Social
  if (body.socialFacebook !== undefined) {
    data.socialFacebook = asNullableString(body.socialFacebook, 300)
  }
  if (body.socialInstagram !== undefined) {
    data.socialInstagram = asNullableString(body.socialInstagram, 300)
  }
  if (body.socialYoutube !== undefined) {
    data.socialYoutube = asNullableString(body.socialYoutube, 300)
  }

  // Author & Newsletter
  if (body.authorName !== undefined) {
    data.authorName = asNullableString(body.authorName, 120) ?? 'Innovation Car Audio'
  }
  if (body.newsletterHeadline !== undefined) {
    data.newsletterHeadline = asNullableString(body.newsletterHeadline, 120) ?? ''
  }
  if (body.newsletterSubtext !== undefined) {
    data.newsletterSubtext = asNullableString(body.newsletterSubtext, 500) ?? ''
  }

  // Footer
  if (body.footerCopyright !== undefined) {
    data.footerCopyright = asNullableString(body.footerCopyright, 300) ?? ''
  }

  // Hero & About me
  if (body.aboutText !== undefined) {
    data.aboutText = asNullableString(body.aboutText, 5000)
  }
  if (body.heroImageUrl !== undefined) {
    data.heroImageUrl = asNullableString(body.heroImageUrl, 500)
  }

  // SEO integrations (GA4, GTM, verifications)
  if (body.gaMeasurementId !== undefined) {
    data.gaMeasurementId = asNullableString(body.gaMeasurementId, 60)
  }
  if (body.gtmId !== undefined) {
    data.gtmId = asNullableString(body.gtmId, 60)
  }
  if (body.verificationGoogle !== undefined) {
    data.verificationGoogle = asNullableString(body.verificationGoogle, 200)
  }
  if (body.verificationBing !== undefined) {
    data.verificationBing = asNullableString(body.verificationBing, 200)
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ ok: false, message: 'Tidak ada field yang diubah.' }, { status: 400 })
  }

  try {
    await db.siteSetting.upsert({
      where: { id: 'global' },
      update: data,
      create: { id: 'global', ...data },
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[api/admin/settings PUT]', msg)
    // Kolom aboutText / heroImageUrl ditambahkan lewat migrasi SQL sekali jalan.
    // PostgREST membalas PGRST204: Could not find the 'aboutText' column of
    // 'site_settings' in the schema cache.
    if (/could not find the .*column|schema cache|column .*(does not exist|not found)/i.test(msg)) {
      return NextResponse.json(
        {
          ok: false,
          code: 'SCHEMA_MISSING',
          message:
            'Kolom aboutText/heroImageUrl belum ada di database. Jalankan file supabase/migrations/2026-12-01-about-hero-dan-urutan.sql di Supabase SQL Editor, lalu simpan lagi.',
        },
        { status: 500 },
      )
    }
    return NextResponse.json(
      { ok: false, message: `Gagal menyimpan pengaturan: ${msg.slice(0, 200)}` },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true })
}
