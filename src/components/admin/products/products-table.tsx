'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { GripVertical, Pencil, Trash2, MessageCircle, Plus, Search, Eye } from 'lucide-react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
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
} from '@/components/ui/alert-dialog'

interface Product {
  id: string
  name: string
  description: string | null
  price: string | null
  category: string
  imageUrl: string | null
  imageAlt: string | null
  waNumber: string
  sortOrder: number
  isActive: boolean
  createdAt: string
}

interface ProductsTableProps {
  products: Product[]
}

/**
 * Baris produk yang bisa digeser (drag & drop) untuk mengubah urutan tampil.
 * Urutan disimpan lewat PUT /api/admin/products/reorder.
 */
function SortableProductRow({
  product,
  canDrag,
  onToggleActive,
  onDeleteRequest,
}: {
  product: Product
  canDrag: boolean
  onToggleActive: (id: string, currentActive: boolean) => void
  onDeleteRequest: (id: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: product.id,
    disabled: !canDrag,
  })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  }

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className="border-b border-border last:border-0 hover:bg-muted/20"
    >
      <td className="w-8 px-1 py-2.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={!canDrag}
          aria-label={`Geser ${product.name} untuk mengubah urutan`}
          title={canDrag ? 'Geser untuk mengubah urutan' : 'Hapus pencarian untuk mengubah urutan'}
          className="inline-flex cursor-grab touch-none items-center justify-center rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </button>
      </td>
      <td className="px-3 py-2.5">
        <div className="relative size-12 overflow-hidden rounded-md border border-border bg-muted">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.imageAlt || product.name}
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
        <div className="font-medium">{product.name}</div>
        <div className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
          {product.description || '-'}
        </div>
      </td>
      <td className="px-3 py-2.5">
        <span className="inline-block rounded bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand">
          {product.category}
        </span>
      </td>
      <td className="px-3 py-2.5 text-xs">{product.price || '-'}</td>
      <td className="px-3 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1 text-emerald-600">
          <MessageCircle className="size-3" />
          {product.waNumber}
        </span>
      </td>
      <td className="px-3 py-2.5">
        <button
          type="button"
          onClick={() => onToggleActive(product.id, product.isActive)}
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium transition-colors ${
            product.isActive
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
              : 'bg-slate-100 text-slate-500 dark:bg-slate-800/40 dark:text-slate-400'
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              product.isActive ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          {product.isActive ? 'Aktif' : 'Nonaktif'}
        </button>
      </td>
      <td className="px-3 py-2.5 text-right">
        <div className="inline-flex gap-1">
          <Button asChild size="sm" variant="ghost" className="size-8 p-0">
            <Link href={`/admin/products/${product.id}`} title="Lihat detail">
              <Eye className="size-3.5" />
            </Link>
          </Button>
          <Button asChild size="sm" variant="ghost" className="size-8 p-0">
            <Link href={`/admin/products/${product.id}/edit`} title="Edit produk">
              <Pencil className="size-3.5" />
            </Link>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="size-8 p-0 text-destructive hover:text-destructive"
            onClick={() => onDeleteRequest(product.id)}
            aria-label={`Hapus ${product.name}`}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </td>
    </tr>
  )
}

export function ProductsTable({ products }: ProductsTableProps) {
  const router = useRouter()
  const [items, setItems] = useState<Product[]>(products)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [savingOrder, setSavingOrder] = useState(false)

  useEffect(() => {
    setItems(products)
  }, [products])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const categories = Array.from(new Set(items.map((p) => p.category))).sort()
  const deleteTarget = items.find((p) => p.id === deleteId) ?? null

  const filtered = items.filter((p) => {
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(search.toLowerCase())
    const matchCategory = filterCategory === 'all' || p.category === filterCategory
    return matchSearch && matchCategory
  })

  // Drag hanya untuk daftar lengkap (tanpa pencarian/filter kategori).
  const canDrag = search.trim() === '' && filterCategory === 'all'

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id || savingOrder) return

    const oldIndex = items.findIndex((p) => p.id === active.id)
    const newIndex = items.findIndex((p) => p.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return

    const previous = items
    const next = arrayMove(items, oldIndex, newIndex)
    setItems(next)
    setSavingOrder(true)
    try {
      const res = await fetch('/api/admin/products/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: next.map((p) => p.id) }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || 'Gagal menyimpan urutan')
      }
      toast.success('Urutan produk disimpan')
      router.refresh()
    } catch (e) {
      setItems(previous)
      toast.error(e instanceof Error ? e.message : 'Gagal menyimpan urutan')
    } finally {
      setSavingOrder(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/products/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || 'Gagal hapus produk')
      }
      toast.success('Produk berhasil dihapus')
      setDeleteId(null)
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal hapus produk')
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
      toast.success(`Produk ${!currentActive ? 'diaktifkan' : 'dinonaktifkan'}`)
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal update status')
    }
  }

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
        <p className="text-sm text-muted-foreground">
          Belum ada produk. Klik tombol di atas untuk menambah produk pertama.
        </p>
        <Button asChild className="mt-4" size="sm">
          <Link href="/admin/products/new">
            <Plus className="size-4" />
            Tambah Produk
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
            placeholder="Cari produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/30">
            <tr>
              <th className="w-8 px-1 py-2.5" aria-label="Geser" />
              <th className="px-3 py-2.5 text-left font-medium">Gambar</th>
              <th className="px-3 py-2.5 text-left font-medium">Nama</th>
              <th className="px-3 py-2.5 text-left font-medium">Kategori</th>
              <th className="px-3 py-2.5 text-left font-medium">Harga</th>
              <th className="px-3 py-2.5 text-left font-medium">WA</th>
              <th className="px-3 py-2.5 text-left font-medium">Status</th>
              <th className="px-3 py-2.5 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={filtered.map((p) => p.id)}
              strategy={verticalListSortingStrategy}
            >
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                      Tidak ada produk yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => (
                    <SortableProductRow
                      key={p.id}
                      product={p}
                      canDrag={canDrag}
                      onToggleActive={handleToggleActive}
                      onDeleteRequest={setDeleteId}
                    />
                  ))
                )}
              </tbody>
            </SortableContext>
          </DndContext>
        </table>
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <GripVertical className="size-3.5" aria-hidden />
        Menampilkan {filtered.length} dari {items.length} produk
        {canDrag
          ? ' — geser ikon di kiri untuk mengubah urutan tampil di landing page.'
          : ' — hapus pencarian/filter untuk mengubah urutan.'}
      </p>

      {/* Konfirmasi hapus (dipakai oleh tombol hapus di setiap baris) */}
      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus produk?</AlertDialogTitle>
            <AlertDialogDescription>
              Produk <strong>&ldquo;{deleteTarget?.name ?? ''}&rdquo;</strong> akan dihapus
              permanen. Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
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
    </>
  )
}
