/**
 * Crea (o deja listo) un usuario básico para probar la app en local.
 *
 * Uso:  npm run seed:demo
 *
 * - Email y contraseña salen de DEMO_EMAIL / DEMO_PASSWORD en el .env; si no
 *   están, usa los valores de abajo.
 * - Si el usuario ya existe, le vuelve a poner esa contraseña (sirve cuando te
 *   la olvidás). No toca ningún otro usuario.
 * - No corre con NODE_ENV=production: es solo para desarrollo.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma';

const DEFAULT_EMAIL = 'demo@solidit.local';
const DEFAULT_PASSWORD = 'demo1234';
const DEFAULT_NAME = 'Usuario Demo';

async function main() {
  if (process.env.NODE_ENV === 'production') {
    console.error('seed:demo es solo para desarrollo (NODE_ENV=production). Usá scripts/create-user.ts.');
    process.exit(1);
  }

  const email = process.env.DEMO_EMAIL || DEFAULT_EMAIL;
  const password = process.env.DEMO_PASSWORD || DEFAULT_PASSWORD;
  const hashed = await bcrypt.hash(password, 12);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { password: hashed } });
    console.log('El usuario demo ya existía: se restableció su contraseña.');
  } else {
    await prisma.user.create({ data: { email, password: hashed, name: DEFAULT_NAME } });
    console.log('Usuario demo creado.');
  }

  console.log(`\n  Email:      ${email}\n  Contraseña: ${password}\n`);
}

main()
  .catch((err) => {
    console.error('No se pudo crear el usuario demo:', err.message);
    process.exit(1);
  })
  .finally(() => process.exit(0));
