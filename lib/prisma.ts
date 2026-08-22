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
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}
 
const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();
 
export default prisma;
 
if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma;