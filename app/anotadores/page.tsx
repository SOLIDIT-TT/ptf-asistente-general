import Link from 'next/link';
import { ChevronLeft, Gamepad2, Calculator, Timer } from 'lucide-react';

interface GameCard {
  href: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  code: string;
}

const GAMES: GameCard[] = [
  {
    href: '/anotadores/truco',
    title: 'Truco',
    description: 'Estilo rústico a 30 pts',
    icon: <Gamepad2 size={48} className="text-slate-700 dark:text-cyan-400" />,
    code: 'MOD_01',
  },
  {
    href: '/anotadores/universalUp',
    title: 'Universal',
    description: 'Suma libre por ronda',
    icon: <Calculator size={48} className="text-slate-700 dark:text-cyan-400" />,
    code: 'MOD_02',
  },
  {
    href: '/anotadores/universalDown',
    title: 'Regresivo',
    description: 'Múltiples jugadores',
    icon: <Timer size={48} className="text-slate-700 dark:text-cyan-400" />,
    code: 'MOD_03',
  },
];

export default function AnotadoresHubPage() {
  return (
    <div className="flex h-full w-full flex-col bg-slate-50 font-sans transition-colors duration-300 dark:bg-slate-900">
      <header className="z-10 flex flex-shrink-0 items-center gap-3 border-b-2 border-slate-300 bg-white px-5 pb-4 pt-10 transition-colors dark:border-slate-700 dark:bg-slate-800">
        <Link
          href="/"
          className="rounded-none border border-slate-300 bg-slate-100 p-2 text-slate-700 transition-colors hover:bg-slate-200 dark:border-cyan-900 dark:bg-slate-700 dark:text-cyan-400 dark:hover:bg-slate-600"
        >
          <ChevronLeft size={20} />
        </Link>
        <h2 className="flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-widest text-slate-800 dark:text-cyan-400">
          <Gamepad2 size={16} /> Hub_Anotadores
        </h2>
      </header>

      <main className="flex flex-1 flex-col justify-center overflow-hidden py-6">
        <div className="mb-4 flex items-end justify-between px-5">
          <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-slate-800 transition-colors dark:text-slate-200">
            &gt; Seleccionar_Módulo
          </h3>
          <span className="font-mono text-[10px] uppercase text-slate-500">Deslizar --&gt;</span>
        </div>

        <div className="flex h-[55vh] min-h-[350px] snap-x snap-mandatory items-center gap-6 overflow-x-auto px-5 pb-8 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {GAMES.map((game) => (
            <Link
              key={game.href}
              href={game.href}
              className="group flex h-full w-[75vw] max-w-[280px] shrink-0 snap-center flex-col items-center justify-center gap-6 border-2 border-slate-300 bg-white p-6 text-center shadow-[6px_6px_0px_rgba(148,163,184,0.4)] transition-all active:translate-x-[4px] active:translate-y-[4px] active:shadow-none dark:border-slate-700 dark:bg-slate-900 dark:shadow-[6px_6px_0px_rgba(15,23,42,1)]"
            >
              <div className="mb-2 flex h-24 w-24 items-center justify-center border-2 border-slate-200 bg-slate-100 transition-transform group-hover:scale-110 dark:border-slate-600 dark:bg-slate-800">
                {game.icon}
              </div>
              <div>
                <h3 className="mb-2 text-2xl font-bold uppercase tracking-widest text-slate-800 dark:text-slate-200">
                  {game.title}
                </h3>
                <p className="font-mono text-xs text-slate-500">{game.description}</p>
              </div>
              <div className="mt-auto border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-800">
                {game.code}
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}