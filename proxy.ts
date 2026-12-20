import NextAuth from 'next-auth';
import authConfig from './lib/auth.config';
 
// Instancia separada y liviana (sin Prisma) solo para este archivo.
// La decisión de qué rutas son públicas vive en el callback "authorized"
// de auth.config.ts, no acá.
export default NextAuth(authConfig).auth;
 
export const config = {
  matcher: [
    // Corre en todo menos: rutas de Auth.js, assets estáticos, manifest, íconos y el service worker
    '/((?!api/auth|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/).*)',
  ],
};
 