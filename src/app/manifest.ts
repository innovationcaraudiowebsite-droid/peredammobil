import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Peredam Mobil Jakarta',
    short_name: 'PMJ',
    description: 'Spesialis Peredam Mobil & Audio Car Jakarta Jabodetabek',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#c48e55',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
