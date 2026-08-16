import NextAuth from 'next-auth';
import authConfig from './lib/auth.config';


// Instancia separada y liviana (sin Prisma) solo para el middleware.
// La decisión de qué rutas son públicas vive en el callback "authorized"
// de auth.config.ts, no acá.
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: [
    // Corre en todo menos: rutas de Auth.js, assets estáticos, íconos y el service worker
    '/((?!api/auth|_next/static|_next/image|favicon.ico|manifest.json|sw.js|icons).*)',
  ],
};
