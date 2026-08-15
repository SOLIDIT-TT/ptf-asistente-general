/**
 * Uso: npx tsx scripts/create-user.ts email@ejemplo.com contraseña123 "Nombre Apellido"
 */
import 'dotenv/config';
import { createUserWithPassword } from '../lib/services/users.service';
 
async function main() {
  const [email, password, name] = process.argv.slice(2);
 
  if (!email || !password) {
    console.error('Uso: npx tsx scripts/create-user.ts <email> <password> [nombre]');
    process.exit(1);
  }
 
  const user = await createUserWithPassword({ email, password, name });
  console.log(`Usuario creado: ${user.email} (id: ${user.id})`);
}
 
main()
  .catch((err) => {
    console.error('Error creando usuario:', err.message);
    process.exit(1);
  })
  .finally(() => process.exit(0));
 