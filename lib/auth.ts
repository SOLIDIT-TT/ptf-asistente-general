import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import prisma from './prisma';
import authConfig from './auth.config';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),

  // Obligatorio: Credentials no es compatible con sesión "database".
  // Google sigue usando la tabla Account (vía el adapter) para linkear la cuenta,
  // pero la sesión en sí viaja en una cookie JWT, no en la tabla Session.
  session: { strategy: 'jwt' },

  providers: [
    // Google queda afuera hasta que definas AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET.
    // Así evitamos que la app rompa o muestre un botón que no funciona.
    // Ojo: este Google es solo para LOGIN (perfil básico). El acceso a
    // Calendar/Gmail se maneja aparte, vía /api/integrations/google/connect,
    // que soporta conectar varias cuentas — ver lib/services/googleOAuth.service.ts
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET ? [Google] : []),
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Contraseña', type: 'password' },
      },
      authorize: async (credentials) => {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        // No revelamos si el problema fue el email o la contraseña (evita user enumeration)
        if (!user?.password) return null;

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return null;

        return { id: user.id, name: user.name, email: user.email, image: user.image };
      },
    }),
  ],

  pages: authConfig.pages,

  callbacks: {
    // Con estrategia JWT, esto corre en cada request: el id del usuario
    // se guarda en el token la primera vez (login) y viaja de ahí en adelante.
    jwt: async ({ token, user }) => {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    session: async ({ session, token }) => {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});
