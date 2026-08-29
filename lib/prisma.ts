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

// OJO: acá cacheamos SIEMPRE, sin importar el ambiente — a diferencia del
// patrón clásico de Prisma (que solo cachea en dev, porque asume que en
// producción el módulo se importa una sola vez). Como acá getPrisma() se
// llama en CADA consulta (vía el Proxy de abajo), sin cachear en producción
// se creaba un PrismaClient nuevo -y un pool de conexiones nuevo- en cada
// query, sin cerrar nunca los anteriores. Eso era la causa real de los
// "pool timeout" que veníamos viendo: no era Docker ni MySQL, éramos nosotros
// agotando las conexiones solos.
function getPrisma(): PrismaClient {
  if (!globalThis.prismaGlobal) {
    globalThis.prismaGlobal = prismaClientSingleton();
  }
  return globalThis.prismaGlobal;
}

const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    return Reflect.get(getPrisma(), prop, receiver);
  },
});

export default prisma;