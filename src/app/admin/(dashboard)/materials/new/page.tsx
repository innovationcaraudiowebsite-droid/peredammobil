import { requireAdmin } from '@/lib/auth'
import { MaterialForm } from '@/components/admin/materials/material-form'
import { Toaster as SonnerToaster } from '@/components/ui/sonner'

export const metadata = {
  title: 'Tambah Bahan — Admin Peredam Mobil Jakarta',
  description: 'Tambah jenis bahan peredam baru untuk landing page.',
  robots: { index: false, follow: false },
}

export default async function NewMaterialPage() {
  await requireAdmin()

  return (
    <>
      <MaterialForm initial={null} />
      <SonnerToaster richColors position="top-right" />
    </>
  )
}
