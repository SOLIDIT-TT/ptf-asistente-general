import type { NextAuthConfig } from 'next-auth';

/**
 * Config compartida SIN adapter de Prisma ni providers que consulten la base.
 * El middleware solo necesita decodificar el JWT de la cookie para saber si
 * hay sesión — no necesita autenticar a nadie ahí. Por eso este archivo es
 * seguro de importar en el Edge runtime; lib/auth.ts (con Prisma adentro) no.
 */
export default {
  pages: {
    signIn: '/login',
  },
  // Sin esto, Auth.js arma las URLs de redirect (callbackUrl, etc.) con un
  // host por default en vez del que realmente usaste para entrar (IP de red,
  // dominio, etc.). Es seguro en nuestro caso: solo confiamos en el Host que
  // el propio servidor Next.js recibe directo, no hay un proxy externo
  // metiendo headers falsos todavía. Si el día de mañana ponés Caddy/Nginx
  // delante, hay que revisar esto de nuevo.
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const publicPaths = ['/', '/login'];
      if (publicPaths.includes(request.nextUrl.pathname)) return true;
      return !!auth?.user;
    },
  },
} satisfies NextAuthConfig;