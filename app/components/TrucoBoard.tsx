'use client';

import { useEffect, useState } from 'react';
import { useTrucoStore, TRUCO_WIN_SCORE } from '@/store/trucoStore';

type Team = 'nosotros' | 'ellos';
type Tone = 'green' | 'red';
const TEAM_LABEL: Record<Team, string> = {
  nosotros: 'Nosotros',
  ellos: 'Ellos',
};

const GROUP_SIZE = 5;
const STAGE_SIZE = 15; // "primera" y "buenas" son mitades de 15
const GROUPS_PER_STAGE = STAGE_SIZE / GROUP_SIZE; // 3 cuadraditos por mitad
const TONE_CLASSES: Record<Tone, { active: string; idle: string }> = {
  green: { active: 'stroke-green-500', idle: 'stroke-green-500/15' },
  red: { active: 'stroke-red-500', idle: 'stroke-red-500/15' },
};
/**
 * Un "cuadradito" de palitos: 4 lados del cuadrado (1 palito por lado)
 * y la diagonal como 5to palito cruzando, al estilo tanteador de truco.
 */
function TallyGroup({ count, tone }: { count: number; tone: Tone }) {
  const { active, idle } = TONE_CLASSES[tone];

  return (
    <svg viewBox="0 0 30 30" className="h-28 w-28 shrink-0 sm:h-30 sm:w-30">
      <line x1="5" y1="5" x2="5" y2="25" strokeWidth="2.5" className={count >= 1 ? active : idle} />
      <line x1="5" y1="5" x2="25" y2="5" strokeWidth="2.5" className={count >= 2 ? active : idle} />
      <line x1="25" y1="5" x2="25" y2="25" strokeWidth="2.5" className={count >= 3 ? active : idle} />
      <line x1="5" y1="25" x2="25" y2="25" strokeWidth="2.5" className={count >= 4 ? active : idle} />
      <line x1="5" y1="5" x2="25" y2="25" strokeWidth="2.5" className={count >= 5 ? active : 'stroke-transparent'} />
    </svg>
  );
}

function TallyBoard({
  team,
  score,
  onTap,
}: {
  team: Team;
  score: number;
  onTap: () => void;
}) {
  // Al llegar a 15 se pasa de mano ("buenas") y el tanteador visual arranca de nuevo.
  const stage = score < STAGE_SIZE ? 0 : 1;
  const visualScore = score - stage * STAGE_SIZE;
  const tone: Tone = stage === 1 ? 'green' : 'red';

  const groups = Array.from({ length: GROUPS_PER_STAGE }, (_, i) =>
    Math.max(0, Math.min(GROUP_SIZE, visualScore - i * GROUP_SIZE))
  );

  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={`Sumar punto a ${TEAM_LABEL[team]}`}
      className="flex flex-col items-center gap-1 rounded-xl p-2 transition hover:bg-foreground/5 active:scale-95"
    >
      <span className="text-[11px] font-medium uppercase tracking-wide text-foreground/40">
        {stage === 1 ? 'Buenas' : 'Primera'}
      </span>
      <div className="flex flex-col gap-2">
        {groups.map((count, i) => (
          <TallyGroup key={i} count={count} tone = {tone} />
        ))}
      </div>
    </button>
  );
}

function TeamColumn({
  team,
  score,
  onChange,
}: {
  team: Team;
  score: number;
  onChange: (delta: 1 | -1) => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center gap-4 rounded-2xl border border-black/10 p-6">
      <h2 className="text-lg font-semibold uppercase tracking-wide text-foreground/70">
        {TEAM_LABEL[team]}
      </h2>

      <span className="text-6xl font-bold tabular-nums">{score}</span>

      <TallyBoard team={team} score={score} onTap={() => onChange(1)} />

      <div className="flex w-full gap-2">
        <button
          onClick={() => onChange(-1)}
          disabled={score <= 0}
          className="flex-1 rounded-lg border border-black/20 py-2 text-xl font-medium disabled:opacity-40"
          aria-label={`Restar punto a ${TEAM_LABEL[team]}`}
        >
          −
        </button>
        <button
          onClick={() => onChange(1)}
          className="flex-1 rounded-lg bg-foreground py-2 text-xl font-medium text-background"
          aria-label={`Sumar punto a ${TEAM_LABEL[team]}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function TrucoBoard() {
  const { nosotros, ellos, addPoints, resetTruco } = useTrucoStore();
  const [hydrated, setHydrated] = useState(false);

  // Evita el flash / mismatch entre el valor por default del server y
  // el valor real que viene de localStorage (persist) en el cliente.
  useEffect(() => {
    setHydrated(true);
  }, []);

  const winner: Team | null =
    nosotros >= TRUCO_WIN_SCORE ? 'nosotros' : ellos >= TRUCO_WIN_SCORE ? 'ellos' : null;

  if (!hydrated) return null;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4 sm:gap-6 sm:p-4">
      {winner && (
        <div className="rounded-xl bg-foreground p-4 text-center text-background">
          <p className="text-lg font-bold">¡Ganó {TEAM_LABEL[winner]}! 🎉</p>
        </div>
      )}

      <div className="flex gap-4">
        <TeamColumn
          team="nosotros"
          score={nosotros}
          onChange={(delta) => addPoints('nosotros', delta)}
        />
        <TeamColumn
          team="ellos"
          score={ellos}
          onChange={(delta) => addPoints('ellos', delta)}
        />
      </div>

      <button
        onClick={resetTruco}
        className="mx-auto rounded-lg border border-black/20 px-6 py-2 text-sm font-medium"
      >
        Reiniciar partida
      </button>
    </div>
  );
}