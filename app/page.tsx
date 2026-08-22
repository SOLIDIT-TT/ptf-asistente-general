import Link from 'next/link';
import { auth, signOut } from '@/lib/auth';
import { Bell, Gamepad2, Calculator, StickyNote } from 'lucide-react';
import WeatherWidget from './components/WeatherWidget';
import CalendarWidget from './components/CalendarWidget';
import GmailWidget from './components/GmailWidget';
import ThemeToggle from './components/ThemeToggle';
import LiveClock from './components/LiveClock';

interface ModuleCard {
  href: string;
  title: string;
  description: string;
  available: boolean;
  icon: React.ReactNode;
}

const MODULES: ModuleCard[] = [
  {
    href: '/anotadores',
    title: 'Anotadores',
    description: 'Truco, universal y regresivo',
    available: true,
    icon: <Gamepad2 size={24} className="text-slate-600 transition-colors dark:text-slate-300" />,
  },
  {
    href: '/notas',
    title: 'Notas Rápidas',
    description: 'Pasá texto entre tus dispositivos',
    available: true,
    icon: <StickyNote size={24} className="text-slate-600 transition-colors dark:text-slate-300" />,
  },
  {
    href: '/finanzas',
    title: 'Finanzas',
    description: 'Control de gastos e ingresos',
    available: false,
    icon: <Calculator size={24} className="text-slate-600 transition-colors dark:text-slate-300" />,
  },
];

export default async function HomePage() {
  const session = await auth();
  const initials = (session?.user?.name || session?.user?.email || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="flex h-full w-full flex-1 flex-col bg-slate-50 font-sans transition-colors duration-300 dark:bg-slate-900">
      {/* HEADER */}
      <header className="z-10 flex-shrink-0 border-b-2 border-slate-300 bg-white px-5 pb-4 pt-10 transition-colors dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded border border-slate-800 bg-slate-900 text-lg font-bold text-white dark:bg-slate-950">
              {session?.user ? initials : 'SI'}
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight text-slate-900 transition-colors dark:text-white">
                {session?.user ? session.user.name || session.user.email : 'SOLID IT'}
              </h2>
              <LiveClock />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button className="relative p-2 text-slate-500 transition-colors hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400">
              <Bell size={24} />
              <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-500 dark:border-slate-800" />
            </button>
          </div>
        </div>

        <div className="mt-3">
          {session?.user ? (
            <form
              action={async () => {
                'use server';
                await signOut({ redirectTo: '/login' });
              }}
            >
              <button type="submit" className="font-mono text-xs font-bold uppercase text-slate-500 underline dark:text-slate-400">
                Cerrar sesión
              </button>
            </form>
          ) : (
            <Link href="/login" className="font-mono text-xs font-bold uppercase text-sky-600 underline dark:text-sky-400">
              Iniciar sesión
            </Link>
          )}
        </div>
      </header>

      {/* ÁREA SCROLLABLE */}
      <main className="flex-1 overflow-y-auto pb-10">
        <div className="space-y-6 px-5 pt-5">
          <WeatherWidget />

          {session?.user && (
            <div>
              <div className="mb-2 flex items-end justify-between">
                <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-slate-800 transition-colors dark:text-slate-200">
                  &gt; Flujo_De_Trabajo
                </h3>
                <span className="font-mono text-[10px] uppercase text-slate-500">Deslizar --&gt;</span>
              </div>

              <div className="-mx-5 flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto px-5 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <div className="w-[85vw] shrink-0 snap-center sm:w-[300px]">
                  <CalendarWidget />
                </div>
                <div className="w-[85vw] shrink-0 snap-center sm:w-[300px]">
                  <GmailWidget />
                </div>
              </div>
            </div>
          )}

          <div>
            <h3 className="mb-3 font-mono text-xs font-bold uppercase tracking-widest text-slate-800 transition-colors dark:text-slate-200">
              &gt; Herramientas
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {MODULES.map((mod) =>
                mod.available ? (
                  <Link
                    key={mod.href}
                    href={mod.href}
                    className="flex w-full flex-col items-start gap-2 rounded-none border-2 border-slate-300 bg-white p-4 text-left shadow-[4px_4px_0px_rgba(148,163,184,0.3)] transition-all active:translate-y-[2px] active:shadow-none dark:border-slate-700 dark:bg-slate-900 dark:shadow-[4px_4px_0px_rgba(15,23,42,1)]"
                  >
                    <div className="mb-1">{mod.icon}</div>
                    <div>
                      <span className="block truncate text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                        {mod.title}
                      </span>
                      <span className="block truncate font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                        {mod.description}
                      </span>
                    </div>
                  </Link>
                ) : (
                  <div
                    key={mod.href}
                    className="flex w-full cursor-not-allowed flex-col items-start gap-2 rounded-none border-2 border-slate-300 bg-white p-4 text-left opacity-40 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div className="mb-1">{mod.icon}</div>
                    <div>
                      <span className="block truncate text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                        {mod.title}
                      </span>
                      <span className="block truncate font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                        Próximamente
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}