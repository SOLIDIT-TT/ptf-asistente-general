import { LogOut } from 'lucide-react';
import { signOut } from '@/lib/auth';
import ThemeToggle from './ThemeToggle';

/**
 * Botón redondo con la inicial del usuario. Al tocarlo despliega el tema y
 * "Cerrar sesión". Usa <details>, así funciona sin JavaScript propio y se
 * puede abrir con teclado.
 */
export default function AccountMenu({ name, email }: { name?: string | null; email?: string | null }) {
  const label = name || email || 'Cuenta';
  const initial = label.trim().charAt(0).toUpperCase() || '?';

  return (
    <details className="group relative">
      <summary
        aria-label={`Cuenta de ${label}`}
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border-[1.5px] border-ink font-display text-lg font-semibold transition-colors hover:bg-surface group-open:bg-surface [&::-webkit-details-marker]:hidden"
      >
        {initial}
      </summary>
      <div className="card absolute right-0 top-[calc(100%+8px)] z-20 w-60 overflow-hidden p-0">
        <div className="border-b border-line px-4 py-3">
          <p className="truncate font-semibold">{name || 'Tu cuenta'}</p>
          {email && <p className="truncate text-sm text-muted">{email}</p>}
        </div>
        <ThemeToggle />
        <form
          action={async () => {
            'use server';
            await signOut({ redirectTo: '/login' });
          }}
        >
          <button
            type="submit"
            className="flex w-full items-center gap-3 border-t border-line px-4 py-3 text-left text-[15px] font-medium transition-colors hover:bg-accent-soft"
          >
            <LogOut size={18} className="text-muted" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </details>
  );
}
