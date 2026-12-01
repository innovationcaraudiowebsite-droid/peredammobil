import Image from 'next/image'

const FALLBACK_SRC = '/hero-peredam-mobil-jakarta.png'
const FALLBACK_ALT =
  'Peredam Mobil Jakarta — Panduan Lengkap Material dan Cara Pasang yang Benar'

/**
 * Hero section — section id="hero".
 * Gambar banner lengkap (berisi judul, subtitle, 3 icon fitur) — tanpa text
 * overlay dan tanpa CTA. Layout = gambar full-bleed dengan rasio 1717×916.
 *
 * `imageUrl` diambil dari Pengaturan Situs (heroImageUrl). Kalau kosong,
 * dipakai gambar bawaan di /public.
 */
export function Hero({
  imageUrl,
  imageAlt,
}: {
  imageUrl?: string | null
  imageAlt?: string | null
}) {
  const src = imageUrl && imageUrl.trim() !== '' ? imageUrl.trim() : FALLBACK_SRC

  return (
    <section id="hero" className="relative w-full overflow-hidden bg-white">
      <div className="relative aspect-[1717/916] w-full">
        <Image
          src={src}
          alt={imageAlt?.trim() || FALLBACK_ALT}
          fill
          priority
          sizes="100vw"
          className="object-contain"
        />
      </div>
    </section>
  )
}
