'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, RotateCcw, ChevronRight } from 'lucide-react';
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
    <div className="flex h-full w-full flex-col bg-slate-100 font-sans transition-colors duration-300 dark:bg-slate-950">
      <header className="z-10 flex flex-shrink-0 items-center gap-3 border-b-2 border-slate-300 bg-slate-200 px-5 pb-4 pt-10 transition-colors dark:border-slate-800 dark:bg-slate-900">
        <Link href="/anotadores" className="-ml-2 rounded-none border border-slate-400 bg-slate-300/50 p-2 text-slate-700 transition-colors hover:bg-slate-300 dark:border-cyan-900/50 dark:bg-slate-800 dark:text-cyan-400 dark:hover:bg-slate-700">
          <ChevronLeft size={20} />
        </Link>
        <h2 className="flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-widest text-slate-800 dark:text-cyan-400">
          Regresivo
        </h2>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-4">
        <div className="w-full max-w-md rounded-none border-2 border-slate-300 bg-white shadow-[4px_4px_0px_rgba(148,163,184,0.5)] dark:border-slate-700 dark:bg-slate-900 dark:shadow-[4px_4px_0px_rgba(15,23,42,1)]">
          <header className="flex items-center gap-2 border-b-2 border-slate-300 bg-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800">
            <div className="h-2 w-2 bg-slate-400 dark:bg-orange-500" />
            <h1 className="font-mono text-sm font-bold uppercase tracking-widest text-slate-800 dark:text-orange-400">
              SYS.INIT // REGRESIVO
            </h1>
          </header>

          <div className="flex flex-col gap-6 p-6">
            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Puntaje inicial
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={initialScore}
                onChange={(e) => setInitialScore(e.target.value)}
                className="rounded-none border-2 border-slate-300 bg-slate-50 px-3 py-3 font-mono font-bold text-slate-900 outline-none transition-colors focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Jugadores ({names.length}/8)
              </label>
              {names.map((name, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => updateName(i, e.target.value)}
                    placeholder={`Jugador ${i + 1}`}
                    className="flex-1 rounded-none border-2 border-slate-300 bg-white px-3 py-2 font-bold outline-none transition-colors focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  {names.length > 1 && (
                    <button
                      onClick={() => removePlayerField(i)}
                      className="border-2 border-slate-300 bg-white px-4 font-bold text-red-500 dark:border-slate-700 dark:bg-slate-950"
                    >
                      X
                    </button>
                  )}
                </div>
              ))}
              {names.length < 8 && (
                <button
                  onClick={addPlayerField}
                  className="mt-1 border-2 border-dashed border-slate-400 p-2 text-xs font-bold uppercase text-slate-500 transition-colors hover:bg-slate-200 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  + Agregar jugador
                </button>
              )}
            </div>

            <button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="mt-2 flex items-center justify-center gap-2 border-2 border-transparent bg-slate-800 py-4 font-mono font-bold uppercase tracking-wider text-white transition-all hover:bg-slate-700 active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-orange-600 dark:hover:bg-orange-500"
            >
              Empezar partida <ChevronRight size={18} />
            </button>
          </div>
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