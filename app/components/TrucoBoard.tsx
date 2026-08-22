'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RotateCcw, ChevronLeft } from 'lucide-react';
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

function TallyGroup({ count, tone }: { count: number; tone: Tone }) {
  const active = tone === 'green' ? 'stroke-green-700 dark:stroke-green-500' : 'stroke-red-700 dark:stroke-red-500';
  const idle = 'stroke-black/10 dark:stroke-white/10';

  return (
    <svg viewBox="0 0 30 30" className="h-24 w-24 shrink-0 drop-shadow-sm sm:h-28 sm:w-28">
      <line x1="4" y1="4" x2="6" y2="26" strokeWidth="2.5" strokeLinecap="round" className={count >= 1 ? active : idle} />
      <line x1="4" y1="5" x2="26" y2="4" strokeWidth="2.5" strokeLinecap="round" className={count >= 2 ? active : idle} />
      <line x1="25" y1="6" x2="24" y2="25" strokeWidth="2.5" strokeLinecap="round" className={count >= 3 ? active : idle} />
      <line x1="4" y1="24" x2="25" y2="26" strokeWidth="2.5" strokeLinecap="round" className={count >= 4 ? active : idle} />
      <line x1="3" y1="4" x2="27" y2="27" strokeWidth="2.5" strokeLinecap="round" className={count >= 5 ? active : 'stroke-transparent'} />
    </svg>
  );
}

function TallyBoard({ team, score, onTap }: { team: Team; score: number; onTap: () => void }) {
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
      className="flex w-full flex-col items-center gap-1 p-2 transition active:scale-95"
    >
      <span className="font-serif text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
        {stage === 1 ? 'Buenas' : 'Primera'}
      </span>
      <div className="flex flex-col gap-2">
        {groups.map((count, i) => (
          <TallyGroup key={i} count={count} tone={tone} />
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
    <div className="flex flex-1 flex-col items-center border-2 border-[#d4c59a] bg-[#f4ebd0] p-4 shadow-lg dark:border-stone-700 dark:bg-stone-800">
      <h3 className="mb-2 text-lg font-bold uppercase tracking-widest text-stone-700 dark:text-stone-400">
        {TEAM_LABEL[team]}
      </h3>
      <div className="mb-4 font-sans text-5xl font-black text-stone-800 dark:text-stone-200">{score}</div>

      <div className="flex w-full flex-1 justify-center">
        <TallyBoard team={team} score={score} onTap={() => onChange(1)} />
      </div>

      <div className="mt-4 flex w-full gap-2">
        <button
          onClick={() => onChange(-1)}
          disabled={score <= 0}
          className="flex-1 border-2 border-[#d4c59a] bg-[#e8dcb8] py-3 text-xl font-bold text-stone-800 active:bg-[#d4c59a] disabled:opacity-50 dark:border-stone-600 dark:bg-stone-700 dark:text-stone-300"
          aria-label={`Restar punto a ${TEAM_LABEL[team]}`}
        >
          −
        </button>
        <button
          onClick={() => onChange(1)}
          className="flex-1 border-2 border-stone-950 bg-stone-800 py-3 text-xl font-bold text-amber-50 active:bg-stone-700 dark:border-stone-500 dark:bg-stone-600 dark:text-stone-100"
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
    <div className="flex h-full w-full flex-col bg-amber-50 font-serif transition-colors duration-300 dark:bg-stone-900">
      <div className="flex items-center justify-between border-b-2 border-[#d4c59a] bg-[#e8dcb8] px-5 py-3 shadow-md dark:border-stone-800 dark:bg-stone-950">
        <Link href="/anotadores" className="border border-[#d4c59a] bg-[#f4ebd0] p-2 text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
          <ChevronLeft size={20} />
        </Link>
        <button
          onClick={resetTruco}
          className="flex items-center gap-2 p-2 text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200"
        >
          <RotateCcw size={20} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        {winner && (
          <div className="border-2 border-green-950 bg-green-800 p-3 text-center font-bold uppercase tracking-widest text-amber-50 shadow-md">
            ¡Ganó {TEAM_LABEL[winner]}!
          </div>
        )}

        <div className="flex flex-1 gap-4">
          <TeamColumn team="nosotros" score={nosotros} onChange={(delta) => addPoints('nosotros', delta)} />
          <TeamColumn team="ellos" score={ellos} onChange={(delta) => addPoints('ellos', delta)} />
        </div>
      </div>
    </div>
  );
}