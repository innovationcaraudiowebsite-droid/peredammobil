import { NextRequest, NextResponse } from 'next/server'

import { requireAdminApi } from '@/lib/auth'
import { db } from '@/lib/db'

export const runtime = 'nodejs'

interface ReorderBody {
  ids?: unknown
}

/**
 * PUT /api/admin/products/reorder — simpan urutan hasil drag & drop.
 * Body: { ids: string[] } — urutan ids menentukan sortOrder (1, 2, 3, ...).
 * Berlaku untuk Paket Layanan maupun Jenis Bahan (sama-sama tabel products).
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

  try {
    await Promise.all(
      (ids as string[]).map((id, index) =>
        db.product.update({ where: { id }, data: { sortOrder: index + 1 } }),
      ),
    )
    return NextResponse.json({ ok: true, count: ids.length })
  } catch (err) {
    console.error('[api/admin/products/reorder PUT] error:', err)
    return NextResponse.json(
      { ok: false, message: 'Gagal menyimpan urutan.' },
      { status: 500 },
    )
  }
}
