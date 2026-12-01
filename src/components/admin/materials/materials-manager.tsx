'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
 * Bahan peredam disimpan di tabel `products` dengan category = "Material".
 * Nomor default WA dipakai karena kolom waNumber wajib di tabel products,
 * walau tidak ditampilkan di section "Jenis Bahan".
 */
const MATERIAL_CATEGORY = 'Material'
const DEFAULT_WA = '6282211222399'

export interface MaterialRow {
  id: string
  name: string
  description: string | null
  sortOrder: number
  isActive: boolean
}

interface FormState {
  name: string
  description: string
  sortOrder: number
  isActive: boolean
}

const emptyForm: FormState = { name: '', description: '', sortOrder: 0, isActive: true }

export function MaterialsManager({ materials }: { materials: MaterialRow[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<MaterialRow | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  function openCreate() {
    setEditing(null)
    setForm({ ...emptyForm, sortOrder: materials.length })
    setOpen(true)
  }

  function openEdit(m: MaterialRow) {
    setEditing(m)
    setForm({
      name: m.name,
      description: m.description ?? '',
      sortOrder: m.sortOrder,
      isActive: m.isActive,
    })
    setOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.name.trim().length < 2) {
      toast.error('Nama bahan minimal 2 karakter.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        category: MATERIAL_CATEGORY,
        waNumber: DEFAULT_WA,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive,
      }
      const res = await fetch(
        editing ? `/api/admin/products/${editing.id}` : '/api/admin/products',
        {
          method: editing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || 'Gagal menyimpan bahan')
      }
      toast.success(editing ? 'Bahan diperbarui' : 'Bahan ditambahkan')
      setOpen(false)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan bahan')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    setDeleting(id)
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || 'Gagal menghapus bahan')
      }
      toast.success('Bahan dihapus')
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus bahan')
    } finally {
      setDeleting(null)
    }
  }

  async function toggleActive(m: MaterialRow) {
    try {
      const res = await fetch(`/api/admin/products/${m.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !m.isActive }),
      })
      if (!res.ok) throw new Error('Gagal mengubah status')
      toast.success(`Bahan ${!m.isActive ? 'diaktifkan' : 'dinonaktifkan'}`)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengubah status')
    }
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          Tambah Bahan
        </Button>
      </div>

      {materials.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <Layers className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            Belum ada jenis bahan. Tambahkan bahan pertama agar section
            &quot;Jenis Bahan Peredam &amp; Fungsinya&quot; tampil di landing page.
          </p>
          <Button onClick={openCreate} size="sm" className="mt-4">
            <Plus className="size-4" />
            Tambah Bahan
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="w-12 px-3 py-2.5 text-left font-medium">#</th>
                <th className="px-3 py-2.5 text-left font-medium">Nama Bahan</th>
                <th className="px-3 py-2.5 text-left font-medium">Fungsi</th>
                <th className="w-20 px-3 py-2.5 text-left font-medium">Urutan</th>
                <th className="w-28 px-3 py-2.5 text-left font-medium">Status</th>
                <th className="w-24 px-3 py-2.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {materials.map((m, i) => (
                <tr key={m.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-3 py-2.5 text-muted-foreground">{i + 1}</td>
                  <td className="px-3 py-2.5 font-medium">{m.name}</td>
                  <td className="max-w-md px-3 py-2.5 text-xs text-muted-foreground">
                    <span className="line-clamp-2">{m.description || '-'}</span>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{m.sortOrder}</td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleActive(m)}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                        m.isActive
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800/40 dark:text-slate-400'
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${m.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`}
                      />
                      {m.isActive ? 'Tampil' : 'Disembunyikan'}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="size-8 p-0"
                        onClick={() => openEdit(m)}
                        title="Edit bahan"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="size-8 p-0 text-destructive hover:text-destructive"
                            title="Hapus bahan"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Hapus bahan?</AlertDialogTitle>
                            <AlertDialogDescription>
                              &quot;{m.name}&quot; akan dihapus permanen dari daftar jenis bahan.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Batal</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(m.id)}
                              disabled={deleting === m.id}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              {deleting === m.id ? 'Menghapus...' : 'Hapus'}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Bahan' : 'Tambah Bahan'}</DialogTitle>
            <DialogDescription>
              Nama dan fungsi bahan akan tampil di landing page section &quot;Jenis Bahan Peredam
              &amp; Fungsinya&quot;.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="material-name">Nama Bahan</Label>
              <Input
                id="material-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Butyl"
                maxLength={120}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="material-desc">Fungsi / Deskripsi</Label>
              <Textarea
                id="material-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Jelaskan fungsi bahan ini dalam 1 paragraf singkat."
                rows={4}
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                {form.description.length}/500 karakter. Maksimal 500.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="material-order">Urutan</Label>
                <Input
                  id="material-order"
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="material-active">Status</Label>
                <select
                  id="material-active"
                  value={form.isActive ? '1' : '0'}
                  onChange={(e) => setForm({ ...form, isActive: e.target.value === '1' })}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="1">Tampil di landing</option>
                  <option value="0">Disembunyikan</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Bahan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
