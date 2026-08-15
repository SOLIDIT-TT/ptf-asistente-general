import Link from 'next/link';

interface GameCard {
  href: string;
  title: string;
  description: string;
  available: boolean;
}

const GAMES: GameCard[] = [
  {
    href: '/anotadores/truco',
    title: 'Truco',
    description: 'Anotador clásico a 30 puntos, por parejas.',
    available: true,
  },
  {
    href: '/anotadores/universalUp',
    title: 'Anotador Universal',
    description: 'Suma libre de puntos por ronda, hasta 100.',
    available: true,
  },
 {
    href: '/anotadores/universalDown',
    title: 'Anotador Regresivo',
    description: 'Definís un puntaje inicial y se va restando.',
    available: true,
  },
];

export default function JuegosPage() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
      <header className="text-center">
        <h1 className="text-2xl font-bold">Anotadores</h1>
        <p className="text-sm text-foreground/60">Elegí un juego para empezar a anotar</p>
      </header>

      <div className="flex flex-col gap-4">
        {GAMES.map((game) =>
          game.available ? (
            <Link
              key={game.href}
              href={game.href}
              className="rounded-2xl border border-black/10 p-5 transition hover:border-black/30"
            >
              <h2 className="text-lg font-semibold">{game.title}</h2>
              <p className="text-sm text-foreground/60">{game.description}</p>
            </Link>
          ) : (
            <div
              key={game.href}
              className="cursor-not-allowed rounded-2xl border border-black/10 p-5 opacity-40"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{game.title}</h2>
                <span className="text-xs uppercase tracking-wide">Próximamente</span>
              </div>
              <p className="text-sm text-foreground/60">{game.description}</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}