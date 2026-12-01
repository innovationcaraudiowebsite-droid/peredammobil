/**
 * About section — section id="about".
 * Judul "About me" + teks yang diisi dari Pengaturan Situs (aboutText).
 * Kalau aboutText kosong, dipakai teks bawaan (lorem ipsum 100 karakter).
 */

// Teks bawaan selama aboutText belum diisi di CMS.
const LOREM_100 = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et magn'

export function About({ text }: { text?: string | null }) {
  const body = text && text.trim() !== '' ? text.trim() : LOREM_100

  return (
    <section id="about" className="bg-background py-16 sm:py-20 lg:py-24">
      <div className="container mx-auto max-w-3xl px-4 text-center">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">About me</h2>
        <p className="mt-4 whitespace-pre-line text-sm sm:text-base text-muted-foreground leading-relaxed">
          {body}
        </p>
      </div>
    </section>
  )
}
