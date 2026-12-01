/**
 * Jenis Bahan Peredam & Fungsinya section — section id="edukasi".
 *
 * Data dikosongkan (user request — mau post konten baru).
 * Sebelumnya hardcoded 4 jenis: Butyl, Absorber, Spant, Nex.
 * Sekarang: empty state, siap diisi konten baru.
 */

export function Education() {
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

        {/* Empty state — data dikosongkan, siap diisi konten baru */}
        <div className="mt-8 rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">
            Belum ada konten jenis bahan. Silakan tambah konten baru.
          </p>
        </div>
      </div>
    </section>
  )
}
