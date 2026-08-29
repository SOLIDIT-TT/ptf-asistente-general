import { PrismaClient } from '../prisma/generated/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const prismaClientSingleton = () => {
  // A diferencia de PrismaPg/PrismaNeon, PrismaMariaDb no acepta el connection
  // string completo: necesita host/user/password/database por separado.
  const dbUrl = new URL(process.env.DATABASE_URL!);

  const adapter = new PrismaMariaDb({
    host: dbUrl.hostname,
    port: dbUrl.port ? parseInt(dbUrl.port, 10) : 3306,
    user: decodeURIComponent(dbUrl.username),
    password: decodeURIComponent(dbUrl.password),
    database: dbUrl.pathname.slice(1), // saca la "/" inicial
    // El server es MySQL 8 (no MariaDB), que por default autentica con
    // caching_sha2_password. Sin esto, el handshake se cuelga esperando la
    // clave RSA en vez de fallar rápido — eso explicaba los "pool timeout"
    // con active=0/idle=0 que veníamos viendo.
    allowPublicKeyRetrieval: true,
  });

  return new PrismaClient({ adapter });
};

declare global {
  var prismaGlobal: undefined | PrismaClient;
}

// OJO: esto es lazy a propósito. Next.js importa este módulo durante el
// build (para "recolectar metadata" de las rutas), sin tener DATABASE_URL
// disponible todavía — eso pasa recién en runtime, dentro del contenedor.
// Si armáramos el PrismaClient acá arriba (al importar el módulo), el build
// explota. Con el Proxy, "new URL(DATABASE_URL)" recién corre la PRIMERA
// vez que alguien hace prisma.algo(...) de verdad, no al importar el archivo.
function getPrisma(): PrismaClient {
  if (!globalThis.prismaGlobal) {
    const client = prismaClientSingleton();
    if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = client;
    return client;
  }
  return globalThis.prismaGlobal;
}

const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    return Reflect.get(getPrisma(), prop, receiver);
  },
});

export default prisma;