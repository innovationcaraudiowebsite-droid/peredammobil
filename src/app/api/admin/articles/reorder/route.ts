import { NextRequest, NextResponse } from 'next/server'

import { requireAdminApi } from '@/lib/auth'
import { db } from '@/lib/db'

export const runtime = 'nodejs'

interface ReorderBody {
  ids?: unknown
  /** Jumlah baris sebelum halaman ini (page-1 * pageSize), default 0. */
  offset?: unknown
}

/**
 * PUT /api/admin/articles/reorder — simpan urutan hasil drag & drop.
 * Body: { ids: string[], offset?: number } — ids adalah urutan artikel pada
 * halaman yang sedang dilihat; sortOrder diisi offset + index + 1 sehingga
 * urutan antar halaman tetap konsisten.
 */
export async function PUT(req: NextRequest) {
  const session = await requireAdminApi()
  if (!session) return NextResponse.json({ ok: false, message: 'Unauthorized' }, { status: 401 })

  let body: ReorderBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, message: 'Body tidak valid.' }, { status: 400 })
  }

  const ids = body.ids
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.length > 200 ||
    ids.some((id) => typeof id !== 'string' || id.trim() === '')
  ) {
    return NextResponse.json(
      { ok: false, message: 'ids harus berupa array id yang tidak kosong.' },
      { status: 400 },
    )
  }

  const rawOffset = Number(body.offset ?? 0)
  const offset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0

  try {
    await Promise.all(
      (ids as string[]).map((id, index) =>
        db.article.update({
          where: { id },
          data: { sortOrder: offset + index + 1 },
        }),
      ),
    )
    return NextResponse.json({ ok: true, count: ids.length })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[api/admin/articles/reorder PUT] error:', msg)
    if (/could not find the .*column|schema cache|column .*(does not exist|not found)/i.test(msg)) {
      return NextResponse.json(
        {
          ok: false,
          code: 'SCHEMA_MISSING',
          message:
            'Kolom sortOrder di tabel articles belum ada. Jalankan file supabase/migrations/2026-12-01-about-hero-dan-urutan.sql di Supabase SQL Editor, lalu coba lagi.',
        },
        { status: 500 },
      )
    }
    return NextResponse.json(
      { ok: false, message: 'Gagal menyimpan urutan artikel.' },
      { status: 500 },
    )
  }
}
