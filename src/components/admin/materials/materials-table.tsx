'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Pencil, Trash2, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

/**
 * Tabel Jenis Bahan — struktur & gaya mengikuti tabel Produk (Paket Layanan).
 */
export interface MaterialRow {
  id: string
  name: string
  description: string | null
  imageUrl: string | null
  imageAlt: string | null
  sortOrder: number
  isActive: boolean
}

interface MaterialsTableProps {
  materials: MaterialRow[]
}

export function MaterialsTable({ materials }: MaterialsTableProps) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = materials.filter((m) => {
    const q = search.toLowerCase()
    return (
      !search ||
      m.name.toLowerCase().includes(q) ||
      (m.description || '').toLowerCase().includes(q)
    )
  })

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/products/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || 'Gagal hapus bahan')
      }
      toast.success('Bahan berhasil dihapus')
      setDeleteId(null)
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal hapus bahan')
    } finally {
      setDeleting(false)
    }
  }

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentActive }),
      })
      if (!res.ok) throw new Error('Gagal update status')
      toast.success(`Bahan ${!currentActive ? 'diaktifkan' : 'dinonaktifkan'}`)
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal update status')
    }
  }

  if (materials.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
        <p className="text-sm text-muted-foreground">
          Belum ada jenis bahan. Klik tombol di atas untuk menambah bahan pertama.
        </p>
        <Button asChild className="mt-4" size="sm">
          <Link href="/admin/materials/new">
            <Plus className="size-4" />
            Tambah Bahan
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <>
      {/* Filter & search */}
      <div className="mb-4 flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Cari bahan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/30">
            <tr>
              <th className="px-3 py-2.5 text-left font-medium">Gambar</th>
              <th className="px-3 py-2.5 text-left font-medium">Nama</th>
              <th className="px-3 py-2.5 text-left font-medium">Kategori</th>
              <th className="px-3 py-2.5 text-left font-medium">Fungsi</th>
              <th className="px-3 py-2.5 text-left font-medium">Urutan</th>
              <th className="px-3 py-2.5 text-left font-medium">Status</th>
              <th className="px-3 py-2.5 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">
                  Tidak ada bahan yang cocok dengan pencarian.
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-3 py-2.5">
                    <div className="relative size-12 overflow-hidden rounded-md border border-border bg-muted">
                      {m.imageUrl ? (
                        <Image
                          src={m.imageUrl}
                          alt={m.imageAlt || m.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="grid h-full place-items-center text-[10px] text-muted-foreground">
                          No img
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{m.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                      {m.description || '-'}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="inline-block rounded bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand">
                      Material
                    </span>
                  </td>
                  <td className="max-w-xs px-3 py-2.5 text-xs text-muted-foreground">
                    <span className="line-clamp-2">{m.description || '-'}</span>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{m.sortOrder}</td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(m.id, m.isActive)}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                        m.isActive
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800/40 dark:text-slate-400'
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          m.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                      {m.isActive ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex gap-1">
                      <Button asChild size="sm" variant="ghost" className="size-8 p-0">
                        <Link href={`/admin/materials/${m.id}/edit`} title="Edit bahan">
                          <Pencil className="size-3.5" />
                        </Link>
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="size-8 p-0 text-destructive hover:text-destructive"
                            onClick={() => setDeleteId(m.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Hapus bahan?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Bahan &quot;{m.name}&quot; akan dihapus permanen. Tindakan ini tidak
                              bisa dibatalkan.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setDeleteId(null)}>
                              Batal
                            </AlertDialogCancel>
                            <AlertDialogAction
                              onClick={handleDelete}
                              disabled={deleting}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              {deleting ? 'Menghapus...' : 'Hapus'}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Menampilkan {filtered.length} dari {materials.length} bahan
      </p>
    </>
  )
}
