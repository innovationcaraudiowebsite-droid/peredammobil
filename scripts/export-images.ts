/**
 * export-images.ts — Download semua gambar dari Supabase Storage
 * ke folder lokal, supaya bisa di-reupload ke storage baru
 * (Cloudinary / Vercel Blob) saat migrasi dari Supabase.
 *
 * Usage:
 *   bun run scripts/export-images.ts
 *
 * Output:
 *   exported-images/
 *   ├── articles-featured/  ← thumbnail artikel
 *   ├── site-assets/        ← produk, logo, landing images
 *   ├── articles-inline/    ← gambar inline artikel
 *   └── manifest.json       ← mapping: oldUrl → localFile
 *
 * Setelah download, re-upload ke storage baru, lalu update
 * image URLs di database (pakai scripts/migrate-image-urls.ts).
 *
 * BUTUH env: SUPABASE_URL + SUPABASE_SECRET_KEY di .env
 */
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
import path from 'node:path'

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://dxtxpobdnskdfqmlskyv.supabase.co'
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY || 'sb_secret_xGUKP5UJpaOq8WF0Hapl3Q_nBZZF2Mv'

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('ERROR: Set SUPABASE_URL + SUPABASE_SECRET_KEY di .env')
  process.exit(1)
}

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } })

const BUCKETS = ['articles-featured', 'site-assets', 'articles-inline']
const OUTPUT_DIR = 'exported-images'
const manifest: { bucket: string; path: string; oldUrl: string; localFile: string; size: number }[] = []

async function listAllFiles(bucket: string, prefix = ''): Promise<{ name: string; prefix?: string }[]> {
  const { data, error } = await sb.storage.from(bucket).list(prefix, { limit: 1000 })
  if (error) {
    console.error(`  list error (${bucket}/${prefix}):`, error.message)
    return []
  }
  const files: { name: string; prefix?: string }[] = []
  for (const item of (data || [])) {
    if (item.id === null) {
      // folder — recurse
      const sub = await listAllFiles(bucket, prefix ? `${prefix}/${item.name}` : item.name)
      files.push(...sub)
    } else {
      files.push({ name: prefix ? `${prefix}/${item.name}` : item.name })
    }
  }
  return files
}

async function downloadFile(bucket: string, filePath: string): Promise<Buffer | null> {
  try {
    const { data, error } = await sb.storage.from(bucket).download(filePath)
    if (error || !data) {
      console.error(`  download fail: ${bucket}/${filePath}`, error?.message || '')
      return null
    }
    return Buffer.from(await data.arrayBuffer())
  } catch (e) {
    console.error(`  download error: ${bucket}/${filePath}`, (e as Error).message)
    return null
  }
}

async function main() {
  console.log('=== exporting Supabase Storage images ===\n')

  // Create output dir
  fs.mkdirSync(OUTPUT_DIR, { recursive: true })

  for (const bucket of BUCKETS) {
    console.log(`\n--- bucket: ${bucket} ---`)
    const bucketDir = path.join(OUTPUT_DIR, bucket)
    fs.mkdirSync(bucketDir, { recursive: true })

    const files = await listAllFiles(bucket)
    console.log(`  found ${files.length} files`)

    let downloaded = 0
    for (const f of files) {
      const buf = await downloadFile(bucket, f.name)
      if (!buf) continue

      // Preserve folder structure
      const localPath = path.join(bucketDir, f.name)
      fs.mkdirSync(path.dirname(localPath), { recursive: true })
      fs.writeFileSync(localPath, buf)
      downloaded++

      const oldUrl = `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${f.name}`
      manifest.push({
        bucket,
        path: f.name,
        oldUrl,
        localFile: `${OUTPUT_DIR}/${bucket}/${f.name}`,
        size: buf.length,
      })
    }
    console.log(`  downloaded ${downloaded}/${files.length} files`)
  }

  // Write manifest
  const manifestPath = path.join(OUTPUT_DIR, 'manifest.json')
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
  console.log(`\n=== manifest written: ${manifestPath} ===`)
  console.log(`total: ${manifest.length} images, ${manifest.reduce((a, m) => a + m.size, 0)} bytes`)
  console.log('\nNext steps:')
  console.log('  1. Re-upload exported-images/ ke Cloudinary atau Vercel Blob')
  console.log('  2. Update image URLs di database (pakai manifest.json mapping)')
  console.log('  3. Test: pastikan gambar load dari URL storage baru')
}

main().catch((e) => { console.error('Export error:', e); process.exit(1) })
