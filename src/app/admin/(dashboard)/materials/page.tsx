import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { MaterialsTable, type MaterialRow } from '@/components/admin/materials/materials-table'
import { Toaster as SonnerToaster } from '@/components/ui/sonner'
import { Layers, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Jenis Bahan — Admin Peredam Mobil Jakarta',
  description: 'Kelola konten section "Jenis Bahan Peredam & Fungsinya" di landing page.',
  robots: { index: false, follow: false },
}

/**
 * Jenis bahan disimpan di tabel `products` dengan category = "Material".
 * Struktur halaman (header, statistik, tabel, halaman form) mengikuti Produk.
 */
export default async function MaterialsPage() {
  await requireAdmin()

  let materials: MaterialRow[] = []
  try {
    const rows = (await db.product.findMany({
      where: { category: 'Material' },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    })) as Array<{
      id: string
      name: string
      description: string | null
      imageUrl: string | null
      imageAlt: string | null
      sortOrder: number
      isActive: boolean
    }>

    materials = (rows || []).map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description ?? null,
      imageUrl: r.imageUrl ?? null,
      imageAlt: r.imageAlt ?? null,
      sortOrder: r.sortOrder ?? 0,
      isActive: r.isActive !== false,
    }))
  } catch (err) {
    console.error('[admin/materials] fetch error:', err)
  }

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
            <Layers className="size-6 text-brand" />
            Jenis Bahan
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola konten landing page Section 3 (Jenis Bahan Peredam &amp; Fungsinya).
            Bahan aktif akan tampil di landing sesuai urutan.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/materials/new">
            <Plus className="size-4" />
            Tambah Bahan
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">Total Bahan</div>
          <div className="mt-1 text-2xl font-bold">{materials.length}</div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">Aktif</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">
            {materials.filter((m) => m.isActive).length}
          </div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">Nonaktif</div>
          <div className="mt-1 text-2xl font-bold text-slate-500">
            {materials.filter((m) => !m.isActive).length}
          </div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">Ada Gambar</div>
          <div className="mt-1 text-2xl font-bold">
            {materials.filter((m) => m.imageUrl).length}
          </div>
        </div>
      </div>

      {/* Table */}
      <MaterialsTable materials={materials} />

      <SonnerToaster richColors position="top-right" />
    </div>
  )
}
