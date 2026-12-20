import Link from 'next/link';
import { ChevronRight, Flame, NotebookPen, Timer } from 'lucide-react';
import PageHeader from '@/app/components/PageHeader';

interface GameCard {
  href: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const GAMES: GameCard[] = [
  { href: '/anotadores/truco', title: 'Truco', description: 'Dos equipos, a 30 puntos con fosforitos', icon: Flame },
  { href: '/anotadores/universalUp', title: 'Universal', description: 'Planilla de suma por ronda, para cualquier juego', icon: NotebookPen },
  { href: '/anotadores/universalDown', title: 'Regresivo', description: 'Cada jugador baja desde un puntaje hasta 0', icon: Timer },
];

export default function AnotadoresHubPage() {
  return (
    <div className="flex h-full w-full flex-col">
      <PageHeader title="Anotadores" />

      <main className="flex-1 overflow-y-auto px-5 pb-8 pt-2">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
          <p className="px-1 pb-1 text-[15px] text-muted">Elegí qué vas a anotar. Cada partida queda guardada en este dispositivo.</p>
          {GAMES.map((game) => {
            const Icon = game.icon;
            return (
              <Link
                key={game.href}
                href={game.href}
                className="card flex items-center gap-4 px-4 py-4 transition-all hover:bg-accent-soft active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
              >
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Icon size={24} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-display text-xl font-semibold">{game.title}</span>
                  <span className="text-sm text-muted">{game.description}</span>
                </div>
                <ChevronRight size={20} className="flex-shrink-0" />
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
