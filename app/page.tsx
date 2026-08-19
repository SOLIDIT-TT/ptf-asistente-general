import Link from 'next/link';
import { auth, signOut } from '@/lib/auth';
import WeatherWidget from '@/app/components/WeatherWidget';
import CalendarWidget from '@/app/components/CalendarWidget';

interface ModuleCard {
  href: string;
  title: string;
  description: string;
  available: boolean;
}

const MODULES: ModuleCard[] = [
  {
    href: '/anotadores',
    title: 'Anotadores',
    description: 'Truco, anotador universal y regresivo.',
    available: true,
  },
  {
    href: '/finanzas',
    title: 'Finanzas',
    description: 'Control de gastos e ingresos.',
    available: false,
  },
];

export default async function HomePage() {
  const session = await auth();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mi Asistente</h1>
          <p className="text-sm text-foreground/60">Elegí un módulo para empezar</p>
        </div>

        {session?.user ? (
          <form
            action={async () => {
              'use server';
              await signOut({ redirectTo: '/login' });
            }}
          >
            <button type="submit" className="text-sm font-medium text-foreground/60 underline">
              Salir
            </button>
          </form>
        ) : (
          <Link href="/login" className="text-sm font-medium underline">
            Iniciar sesión
          </Link>
        )}
      </header>

      {session?.user && (
        <p className="text-sm text-foreground/60">
          Hola, {session.user.name || session.user.email}
        </p>
      )}

      <WeatherWidget />

      {session?.user && <CalendarWidget />}

      <div className="flex flex-col gap-4">
        {MODULES.map((mod) =>
          mod.available ? (
            <Link
              key={mod.href}
              href={mod.href}
              className="rounded-2xl border border-black/10 p-5 transition hover:border-black/30"
            >
              <h2 className="text-lg font-semibold">{mod.title}</h2>
              <p className="text-sm text-foreground/60">{mod.description}</p>
            </Link>
          ) : (
            <div
              key={mod.href}
              className="cursor-not-allowed rounded-2xl border border-black/10 p-5 opacity-40"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{mod.title}</h2>
                <span className="text-xs uppercase tracking-wide">Próximamente</span>
              </div>
              <p className="text-sm text-foreground/60">{mod.description}</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}