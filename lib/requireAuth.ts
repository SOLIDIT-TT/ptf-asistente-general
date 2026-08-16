import { auth } from '@/lib/auth';

/**
 * Usar al principio de cualquier Server Action o route handler que necesite
 * un usuario logueado. Tira error si no hay sesión (lo podés capturar en el
 * componente que llama a la action, o dejar que Next.js muestre error.tsx).
 */
export async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error('No autenticado');
  }
  return session.user.id;
}
