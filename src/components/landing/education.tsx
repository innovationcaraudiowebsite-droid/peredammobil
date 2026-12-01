import Image from 'next/image'

import { db } from '@/lib/db'

/**
 * Jenis Bahan Peredam & Fungsinya section — section id="edukasi".
 *
 * Data diambil dari tabel `products` dengan category = "Material"
 * (dikelola dari CMS: /admin/materials). Hanya item isActive yang tampil,
 * diurutkan berdasarkan sortOrder. Gambar (imageUrl) opsional.
 */

interface MaterialItem {
  id: string
  name: string
  description: string | null
  imageUrl: string | null
  imageAlt: string | null
}

async function getMaterials(): Promise<MaterialItem[]> {
  try {
    const rows = (await db.product.findMany({
      where: { category: 'Material', isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    })) as Array<{
      id: string
      name: string
      description: string | null
      imageUrl: string | null
      imageAlt: string | null
    }>

    return (rows || []).map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description ?? null,
      imageUrl: r.imageUrl ?? null,
      imageAlt: r.imageAlt ?? null,
    }))
  } catch (err) {
    console.error('[landing/education] gagal memuat jenis bahan:', err)
    return []
  }
}

export async function Education() {
  const materials = await getMaterials()

  return (
    <section id="edukasi" className="border-t border-border bg-muted/30">
      <div className="container mx-auto max-w-7xl px-4 py-12 sm:py-16 lg:py-20">
        {/* Section header */}
        <div className="max-w-2xl">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Jenis Bahan Peredam &amp; Fungsinya
          </h2>
          <p className="mt-2 text-sm sm:text-base text-muted-foreground">
            Kenali jenis material peredam yang dipakai workshop profesional.
          </p>
        </div>

        {materials.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <p className="text-sm text-muted-foreground">
              Belum ada konten jenis bahan. Silakan tambah konten baru.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:gap-6 md:grid-cols-2">
            {materials.map((m, i) => (
              <article
                key={m.id}
                className="flex gap-4 rounded-xl border border-border bg-card p-5 sm:p-6"
              >
                {m.imageUrl ? (
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24">
                    <Image
                      src={m.imageUrl}
                      alt={m.imageAlt?.trim() || m.name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div
                    aria-hidden
                    className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand/15 text-xl font-bold text-brand sm:size-14 sm:text-2xl"
                  >
                    {String(i + 1).padStart(2, '0')}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold tracking-tight sm:text-xl">{m.name}</h3>
                  {m.description ? (
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {m.description}
                    </p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
