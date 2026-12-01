'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Loader2, Save, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

/**
 * Form Jenis Bahan — layout & gaya mengikuti form Produk (Paket Layanan).
 * Bahan disimpan di tabel `products` dengan category = "Material".
 *
 * Gambar: file dipilih → pratinjau lokal tampil lebih dulu, upload baru
 * dijalankan setelah tombol "Unggah Gambar" diklik.
 */
export interface InitialMaterialData {
  id?: string
  name: string
  description: string | null
  imageUrl: string | null
  imageAlt: string | null
  sortOrder: number
  isActive: boolean
}

const MATERIAL_CATEGORY = 'Material'
const DEFAULT_WA = '6282211222399'

export function MaterialForm({ initial }: { initial: InitialMaterialData | null }) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [form, setForm] = useState<InitialMaterialData>(
    initial ?? {
      name: '',
      description: '',
      imageUrl: null,
      imageAlt: '',
      sortOrder: 0,
      isActive: true,
    },
  )

  const patch = (p: Partial<InitialMaterialData>) => setForm((prev) => ({ ...prev, ...p }))

  // Bersihkan object URL pratinjau.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function pickFile(file: File) {
    if (!file.type.startsWith('image/')) {
      toast.error('File harus berupa gambar')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Ukuran gambar maksimal 8 MB')
      return
    }
    setPendingFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  function cancelPending() {
    setPendingFile(null)
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function uploadPending() {
    if (!pendingFile) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', pendingFile)
      const res = await fetch('/api/admin/upload-product', { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok || !data.url) {
        throw new Error(data.message || 'Gagal upload gambar')
      }
      patch({ imageUrl: data.url as string })
      toast.success('Gambar berhasil diupload')
      cancelPending()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal upload gambar')
    } finally {
      setUploading(false)
    }
  }

  const handleSave = async (active: boolean) => {
    if (form.name.trim().length < 3) {
      toast.error('Nama bahan minimal 3 karakter')
      return
    }
    if (pendingFile) {
      toast.error('Gambar belum diunggah', {
        description: 'Klik "Unggah Gambar" dulu, atau Batal untuk membuang pratinjau.',
      })
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: (form.description || '').trim(),
        imageUrl: form.imageUrl,
        imageAlt: (form.imageAlt || '').trim() || form.name.trim(),
        category: MATERIAL_CATEGORY,
        waNumber: DEFAULT_WA,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: active,
      }
      const res = await fetch(
        form.id ? `/api/admin/products/${form.id}` : '/api/admin/products',
        {
          method: form.id ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || 'Gagal simpan bahan')
      }
      toast.success(form.id ? 'Bahan berhasil diupdate' : 'Bahan berhasil dibuat')
      router.push('/admin/materials')
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal simpan bahan')
    } finally {
      setSaving(false)
    }
  }

  const shownImage = previewUrl ?? form.imageUrl

  return (
    <div className="mx-auto max-w-2xl">
      {/* Back link */}
      <div className="mb-4">
        <Link
          href="/admin/materials"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Daftar Jenis Bahan
        </Link>
      </div>

      <h1 className="mb-1 text-xl font-bold tracking-tight sm:text-2xl">
        {form.id ? 'Edit Bahan' : 'Tambah Bahan'}
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Isi data bahan. Bahan aktif akan tampil di landing page Section 3 (Jenis Bahan Peredam
        &amp; Fungsinya).
      </p>

      <div className="space-y-5">
        {/* Nama Bahan */}
        <div className="space-y-2">
          <Label htmlFor="name" className="text-sm font-semibold">
            Nama Bahan *
          </Label>
          <Input
            id="name"
            value={form.name}
            onChange={(e) => patch({ name: e.target.value })}
            placeholder="Contoh: Butyl"
            className="h-11"
            maxLength={120}
          />
        </div>

        {/* Deskripsi / Fungsi */}
        <div className="space-y-2">
          <Label htmlFor="description" className="text-sm font-semibold">
            Fungsi / Deskripsi
          </Label>
          <Textarea
            id="description"
            value={form.description || ''}
            onChange={(e) => patch({ description: e.target.value })}
            placeholder="Jelaskan fungsi bahan ini dalam 1 paragraf singkat..."
            rows={4}
            maxLength={500}
          />
          <p className="text-xs text-muted-foreground">
            {(form.description || '').length}/500 karakter
          </p>
        </div>

        {/* Upload Gambar — pratinjau dulu, upload setelah dikonfirmasi */}
        <div className="space-y-2">
          <Label className="text-sm font-semibold">Gambar Bahan</Label>
          <div className="flex gap-3">
            <div className="relative size-24 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
              {shownImage ? (
                <>
                  {previewUrl ? (
                    // Pratinjau lokal sebelum upload — belum masuk storage.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewUrl} alt="Pratinjau" className="h-full w-full object-cover" />
                  ) : (
                    <Image
                      src={shownImage}
                      alt={form.imageAlt || form.name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  )}
                  {!previewUrl && (
                    <button
                      type="button"
                      onClick={() => patch({ imageUrl: null })}
                      className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
                      aria-label="Hapus gambar"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </>
              ) : (
                <div className="grid h-full place-items-center text-[10px] text-muted-foreground">
                  No img
                </div>
              )}
            </div>

            <div className="flex-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) pickFile(file)
                }}
              />

              {previewUrl ? (
                <>
                  <p className="mb-1.5 text-xs font-medium text-amber-600">
                    Pratinjau — gambar belum diunggah.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={uploadPending}
                      disabled={uploading}
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="size-4" />
                          Unggah Gambar
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={cancelPending}
                      disabled={uploading}
                    >
                      Batal
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="size-4" />
                    {form.imageUrl ? 'Ganti Gambar' : 'Upload Gambar'}
                  </Button>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Format: JPG, PNG, WebP. Maks 8MB. Auto-resize 800×800.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Alt text */}
        <div className="space-y-2">
          <Label htmlFor="imageAlt" className="text-sm font-semibold">
            Alt Text Gambar
          </Label>
          <Input
            id="imageAlt"
            value={form.imageAlt || ''}
            onChange={(e) => patch({ imageAlt: e.target.value })}
            placeholder="Deskripsi gambar untuk SEO & aksesibilitas"
            className="h-11"
          />
        </div>

        {/* Order */}
        <div className="space-y-2">
          <Label htmlFor="sortOrder" className="text-sm font-semibold">
            Urutan Tampil
          </Label>
          <Input
            id="sortOrder"
            type="number"
            value={form.sortOrder}
            onChange={(e) => patch({ sortOrder: parseInt(e.target.value) || 0 })}
            placeholder="0"
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">
            Bahan dengan order lebih kecil tampil lebih dulu.
          </p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-8 flex flex-wrap gap-2">
        <Button type="button" onClick={() => handleSave(true)} disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Menyimpan...
            </>
          ) : (
            <>
              <Save className="size-4" />
              {form.id ? 'Update & Aktifkan' : 'Simpan & Aktifkan'}
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => handleSave(false)}
          disabled={saving}
        >
          Simpan sebagai Draft
        </Button>
        <Button asChild variant="ghost">
          <Link href="/admin/materials">Batal</Link>
        </Button>
      </div>
    </div>
  )
}
