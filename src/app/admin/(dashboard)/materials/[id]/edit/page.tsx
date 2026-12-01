import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'
import { MaterialForm, type InitialMaterialData } from '@/components/admin/materials/material-form'
import { Toaster as SonnerToaster } from '@/components/ui/sonner'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Edit Bahan — Admin Peredam Mobil Jakarta',
  description: 'Edit jenis bahan peredam yang sudah ada.',
  robots: { index: false, follow: false },
}

export default async function EditMaterialPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin()
  const { id } = await params

  let material: any = null
  try {
    material = await db.product.findUnique({ where: { id } })
  } catch (err) {
    console.error('[edit-material] fetch error:', err)
  }

  if (!material || material.category !== 'Material') notFound()

  const initial: InitialMaterialData = {
    id: material.id,
    name: material.name ?? '',
    description: material.description ?? '',
    imageUrl: material.imageUrl ?? null,
    imageAlt: material.imageAlt ?? '',
    sortOrder: material.sortOrder ?? 0,
    isActive: material.isActive ?? true,
  }

  return (
    <>
      <MaterialForm initial={initial} />
      <SonnerToaster richColors position="top-right" />
    </>
  )
}
