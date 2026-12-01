import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { MaterialsManager, type MaterialRow } from '@/components/admin/materials/materials-manager'
import { Toaster as SonnerToaster } from '@/components/ui/sonner'
import { Layers } from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Jenis Bahan — Admin Peredam Mobil Jakarta',
  description: 'Kelola konten section "Jenis Bahan Peredam & Fungsinya" di landing page.',
  robots: { index: false, follow: false },
}

/**
 * Jenis bahan disimpan di tabel `products` dengan category = "Material".
 * Halaman ini menyaring kategori tersebut supaya admin bisa mengelola
 * section "Jenis Bahan Peredam & Fungsinya" tanpa tercampur Paket Layanan.
 */
export default async function MaterialsPage() {
  await requireAdmin()

  let materials: MaterialRow[] = []
  try {
    const rows = (await db.product.findMany({
      where: { category: 'Material' },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    })) as Array<{
      id: string
      name: string
      description: string | null
      sortOrder: number
      isActive: boolean
    }>

    materials = (rows || []).map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description ?? null,
      sortOrder: r.sortOrder ?? 0,
      isActive: r.isActive !== false,
    }))
  } catch (err) {
    console.error('[admin/materials] fetch error:', err)
  }

  const activeCount = materials.filter((m) => m.isActive).length

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <Layers className="size-6 text-brand" />
          Jenis Bahan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola konten landing page section 3 &quot;Jenis Bahan Peredam &amp; Fungsinya&quot;.
          Bahan yang berstatus tampil akan muncul di halaman depan sesuai urutan.
        </p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">Total Bahan</div>
          <div className="mt-1 text-2xl font-bold">{materials.length}</div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">Tampil di Landing</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">{activeCount}</div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">Disembunyikan</div>
          <div className="mt-1 text-2xl font-bold text-slate-500">
            {materials.length - activeCount}
          </div>
        </div>
      </div>

      <MaterialsManager materials={materials} />

      <SonnerToaster richColors position="top-right" />
    </div>
  )
}
