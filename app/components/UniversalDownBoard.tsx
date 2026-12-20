'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, RotateCcw, ChevronRight, X } from 'lucide-react';
import PageHeader from './PageHeader';
import {
  useUniversalDownStore,
  getUniversalDownWinners,
} from '@/store/universalDownStore';

const COLOR_PALETTE = [
  'bg-red-600', 'bg-blue-600', 'bg-emerald-600', 'bg-amber-500',
  'bg-violet-600', 'bg-cyan-600', 'bg-pink-600', 'bg-orange-600',
];

const FONT_PALETTE = [
  'Impact, Charcoal, sans-serif',
  '"Courier New", Courier, monospace',
  'Georgia, serif',
  '"Trebuchet MS", Helvetica, sans-serif',
  '"Arial Black", Gadget, sans-serif',
  '"Comic Sans MS", cursive, sans-serif',
  '"Palatino Linotype", "Book Antiqua", Palatino, serif',
  '"Lucida Console", Monaco, monospace',
];

function SetupForm({ onSubmit }: { onSubmit: (names: string[], initialScore: number) => void }) {
  const [names, setNames] = useState(['', '']);
  const [initialScore, setInitialScore] = useState('20');

  const updateName = (index: number, value: string) => {
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  };

  const addPlayerField = () => setNames((prev) => (prev.length < 8 ? [...prev, ''] : prev));
  const removePlayerField = (index: number) => setNames((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = () => {
    const cleanNames = names.map((n) => n.trim()).filter(Boolean);
    const score = parseInt(initialScore, 10);
    if (cleanNames.length < 1 || Number.isNaN(score) || score <= 0) return;
    onSubmit(cleanNames, score);
  };

  const canSubmit =
    names.map((n) => n.trim()).filter(Boolean).length >= 1 &&
    !Number.isNaN(parseInt(initialScore, 10)) &&
    parseInt(initialScore, 10) > 0;

  return (
    <div className="flex h-full w-full flex-col">
      <PageHeader title="Regresivo" backHref="/anotadores" backLabel="Volver a anotadores" />

      <div className="flex-1 overflow-y-auto px-5 pb-8 pt-2">
        <div className="card mx-auto flex w-full max-w-md flex-col gap-6 p-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="initial-score" className="text-sm font-semibold">
              Puntaje inicial
            </label>
            <input
              id="initial-score"
              type="number"
              inputMode="numeric"
              min={1}
              value={initialScore}
              onChange={(e) => setInitialScore(e.target.value)}
              className="h-12 rounded-[4px] border-[1.5px] border-ink bg-paper px-3 font-display text-2xl font-semibold text-ink outline-none transition-colors focus:border-accent"
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">
              Jugadores <span className="font-normal text-muted">({names.length}/8)</span>
            </span>
            {names.map((name, i) => (
              <div key={i} className="flex gap-2">
                <label htmlFor={`player-${i}`} className="sr-only">
                  Jugador {i + 1}
                </label>
                {/* min-w-0: sin esto el input no se achica y empuja el botón fuera de la tarjeta */}
                <input
                  id={`player-${i}`}
                  type="text"
                  value={name}
                  onChange={(e) => updateName(i, e.target.value)}
                  placeholder={`Jugador ${i + 1}`}
                  className="h-12 min-w-0 flex-1 rounded-[4px] border border-line bg-paper px-3 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-accent"
                />
                {names.length > 1 && (
                  <button
                    onClick={() => removePlayerField(i)}
                    aria-label={`Quitar jugador ${i + 1}`}
                    className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-[4px] border border-line text-muted transition-colors hover:border-red-700 hover:text-red-700 dark:hover:border-red-400 dark:hover:text-red-400"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            ))}
            {names.length < 8 && (
              <button
                onClick={addPlayerField}
                className="mt-1 h-11 rounded-[4px] border-[1.5px] border-dashed border-line text-sm font-semibold text-accent transition-colors hover:bg-accent-soft"
              >
                + Agregar jugador
              </button>
            )}
          </div>

          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex h-[52px] items-center justify-center gap-2 rounded-[4px] border-[1.5px] border-ink bg-accent font-display text-lg font-semibold text-on-accent shadow-[3px_3px_0_var(--shadow)] transition-all hover:bg-accent-strong active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            Empezar partida <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UniversalDownBoard() {
  const state = useUniversalDownStore();
  const { players, configured, setup, subtractRoundPoints, reset } = state;
  const winners = getUniversalDownWinners(state);

  if (!configured) {
    return <SetupForm onSubmit={setup} />;
  }

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-slate-950">
      {/* Controles flotantes arriba */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 z-50 flex justify-between p-4">
        <Link
          href="/anotadores"
          className="pointer-events-auto flex items-center bg-black/60 p-3 text-white backdrop-blur-md border-2 border-white/10 shadow-xl"
          title="Volver al hub"
        >
          <ChevronLeft size={20} />
        </Link>
        <button
          onClick={reset}
          className="pointer-events-auto flex items-center bg-black/60 p-3 text-white backdrop-blur-md border-2 border-white/10 shadow-xl"
          title="Nueva partida"
        >
          <RotateCcw size={20} />
        </button>
      </div>

      {/* Bloques: grilla 2x2 con 4 jugadores (uno por esquina), apilado en el resto de los casos */}
      <div className={players.length === 4 ? 'grid h-full w-full flex-1 grid-cols-2 grid-rows-2' : 'flex h-full w-full flex-1 flex-col'}>
        {players.map((p, i) => {
          const isWinner = winners.some((w) => w.id === p.id);
          const color = COLOR_PALETTE[i % COLOR_PALETTE.length];
          const font = FONT_PALETTE[i % FONT_PALETTE.length];
          const isGrid = players.length === 4;
          // Con 2 jugadores (apilados), el primero queda invertido para jugar cara a cara.
          // Con 4 (en esquinas), la fila de arriba queda invertida por el mismo motivo:
          // están "del otro lado de la mesa".
          const flipped = players.length === 2 ? i === 0 : isGrid ? i < 2 : false;

          return (
            <div
              key={p.id}
              onClick={() => subtractRoundPoints(p.id, 1)}
              className={`relative flex w-full flex-1 select-none flex-col items-center justify-center ${color} cursor-pointer touch-manipulation transition-all duration-300 active:brightness-90 ${
                isGrid ? 'border-2 border-slate-950' : 'border-b-4 border-slate-950 last:border-b-0'
              } ${isWinner ? 'ring-4 ring-inset ring-white' : ''}`}
              style={{ transform: flipped ? 'rotate(180deg)' : 'none' }}
            >
              <div
                className={`pointer-events-none leading-none tracking-tighter text-white drop-shadow-[4px_4px_0px_rgba(0,0,0,0.5)] tabular-nums ${
                  isGrid ? 'text-[12vw]' : 'text-[18vw]'
                }`}
                style={{ fontFamily: font, fontWeight: 900 }}
              >
                {p.score}
              </div>

              <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-0.5">
                <span className="font-mono text-xs font-bold uppercase text-white/70">{p.name}</span>
                {isWinner && <span className="font-mono text-[10px] font-bold uppercase text-white">¡Llegó a 0! 🎉</span>}
                <span className="font-mono text-[10px] uppercase text-white/30">Tap: -1</span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  subtractRoundPoints(p.id, -1);
                }}
                className={`absolute z-10 flex items-center justify-center border-2 border-white/20 bg-black/30 text-white shadow-[4px_4px_0px_rgba(0,0,0,0.5)] backdrop-blur-sm transition-all active:translate-y-[2px] active:shadow-none ${
                  isGrid ? 'bottom-3 right-3 h-11 w-11' : 'bottom-6 right-6 h-16 w-16'
                }`}
                aria-label={`Sumar punto a ${p.name} (corrección)`}
              >
                <span className={`font-bold leading-none ${isGrid ? 'text-xl' : 'text-3xl'}`}>+</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}