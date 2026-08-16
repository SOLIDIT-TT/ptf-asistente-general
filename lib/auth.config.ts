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
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const publicPaths = ['/', '/login'];
      if (publicPaths.includes(request.nextUrl.pathname)) return true;
      return !!auth?.user;
    },
  },
} satisfies NextAuthConfig;
