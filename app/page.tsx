import Link from 'next/link';
import { auth } from '@/lib/auth';
import { Gamepad2, StickyNote, Calculator, ChevronRight, CalendarDays, Dumbbell } from 'lucide-react';
import WeatherWidget from './components/WeatherWidget';
import CalendarWidget from './components/CalendarWidget';
import AccountMenu from './components/AccountMenu';
import ThemeButton from './components/ThemeButton';

interface ModuleCard {
  href: string;
  title: string;
  description: string;
  available: boolean;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const MODULES: ModuleCard[] = [
  { href: '/agenda', title: 'Agenda', description: 'Mes, semana y próximos eventos', available: true, icon: CalendarDays },
  { href: '/gimnasio', title: 'Gimnasio', description: 'Racha semanal y series por ejercicio', available: true, icon: Dumbbell },
  { href: '/anotadores', title: 'Anotadores', description: 'Truco, universal y regresivo', available: true, icon: Gamepad2 },
  { href: '/notas', title: 'Portapapeles', description: 'Pasá texto entre dispositivos', available: true, icon: StickyNote },
  { href: '/finanzas', title: 'Finanzas', description: 'Próximamente', available: false, icon: Calculator },
];

// La app es de uso personal en Argentina: fijamos la zona horaria para que el
// saludo no dependa de dónde corra el servidor.
const TZ = 'America/Argentina/Buenos_Aires';

function greetingFor(date: Date) {
  const hour = Number(new Intl.DateTimeFormat('es-AR', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).format(date));
  if (hour >= 6 && hour < 13) return 'Buen día';
  if (hour >= 13 && hour < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

function dateLine(date: Date) {
  const weekday = new Intl.DateTimeFormat('es-AR', { weekday: 'long', timeZone: TZ }).format(date);
  const day = new Intl.DateTimeFormat('es-AR', { day: 'numeric', timeZone: TZ }).format(date);
  const month = new Intl.DateTimeFormat('es-AR', { month: 'long', timeZone: TZ }).format(date);
  return `${weekday} ${day} · ${month}`;
}

export default async function HomePage() {
  const session = await auth();
  const user = session?.user;
  const now = new Date();
  const firstName = user?.name?.split(' ')[0];
  const [first, ...rest] = MODULES.filter((m) => m.available);
  const upcoming = MODULES.filter((m) => !m.available);

  return (
    <div className="flex h-full w-full flex-1 flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-5 pb-10 pt-[max(3rem,env(safe-area-inset-top))]">
        {/* ENCABEZADO */}
        <header className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{dateLine(now)}</span>
            <div className="flex items-center gap-2">
              <ThemeButton />
              {user ? (
                <AccountMenu name={user.name} email={user.email} />
              ) : (
                <Link
                  href="/login"
                  className="flex h-11 items-center whitespace-nowrap rounded-[4px] border-[1.5px] border-ink px-4 text-sm font-semibold hover:bg-surface"
                >
                  Iniciar sesión
                </Link>
              )}
            </div>
          </div>
          <h1 className="font-display text-[38px] font-semibold leading-[1.05] tracking-tight">
            {greetingFor(now)}
            {firstName ? (
              <>
                ,<br />
                {firstName}.
              </>
            ) : (
              '.'
            )}
          </h1>
          <WeatherWidget />
        </header>

        {/* AGENDA */}
        {user && <CalendarWidget />}

        {/* HERRAMIENTAS */}
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold">Herramientas</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[first, ...rest].map((mod, i) => {
              const Icon = mod.icon;
              const primary = i === 0;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className={`flex items-center gap-3.5 rounded-[4px] border-[1.5px] px-4 py-3.5 transition-transform active:translate-x-[2px] active:translate-y-[2px] ${
                    primary
                      ? 'border-ink bg-accent text-on-accent hover:bg-accent-strong'
                      : 'border-ink bg-surface text-ink hover:bg-accent-soft'
                  }`}
                >
                  <Icon size={24} className={primary ? '' : 'text-accent'} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-display text-lg font-semibold">{mod.title}</span>
                    <span className={`truncate text-[13px] ${primary ? 'text-on-accent-muted' : 'text-muted'}`}>
                      {mod.description}
                    </span>
                  </div>
                  <ChevronRight size={20} />
                </Link>
              );
            })}
            {upcoming.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.href}
                  className="flex items-center gap-3.5 rounded-[4px] border-[1.5px] border-dashed border-line px-4 py-3 text-muted"
                >
                  <Icon size={22} />
                  <span className="flex-1 text-[15px] font-semibold">{mod.title}</span>
                  <span className="text-xs">{mod.description}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
