import type { MetadataRoute } from 'next';

// Next.js sirve esto como /manifest.webmanifest y agrega el <link> solo.
// Ojo: esa ruta tiene que estar excluida en el matcher de proxy.ts, porque
// el navegador la pide sin cookies de sesión.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'SOLID IT — Asistente General',
    short_name: 'SOLID IT',
    description: 'Asistente general SOLID IT',
    lang: 'es-AR',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f6f1e7', // papel
    theme_color: '#f6f1e7',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
