'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, RotateCcw } from 'lucide-react';
import {
  useUniversalUpStore,
  getUniversalUpWinners,
  type RoundEntry,
  type UniversalPlayer,
} from '@/store/universalUpStore';

// Fondo de "hoja rayada": líneas horizontales cada 2rem + margen rojo a la izquierda
const PAPER_BG: React.CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(transparent, transparent 2rem, #93c5fd55 2rem, #93c5fd55 calc(2rem + 1px))',
  backgroundPosition: '0 1.5rem',
};

function SetupForm({ onSubmit }: { onSubmit: (names: string[], target: number) => void }) {
  const [names, setNames] = useState(['', '']);
  const [target, setTarget] = useState('100');

  const updateName = (index: number, value: string) => {
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  };

  const addPlayerField = () => setNames((prev) => [...prev, '']);
  const removePlayerField = (index: number) => setNames((prev) => prev.filter((_, i) => i !== index));

  const cleanNames = names.map((n) => n.trim()).filter(Boolean);
  const targetValue = parseInt(target, 10);
  const canSubmit = cleanNames.length >= 2 && !Number.isNaN(targetValue) && targetValue > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit(cleanNames, targetValue);
  };

  return (
    <div className="flex h-full w-full flex-col font-handwriting text-2xl text-slate-800" style={PAPER_BG}>
      <header className="flex flex-shrink-0 items-center gap-3 border-b-2 border-slate-300 bg-[#fdfaf3]/80 px-5 pb-4 pt-10 font-sans backdrop-blur-sm">
        <Link href="/anotadores" className="rounded-none border border-slate-300 bg-slate-100 p-2 text-slate-700">
          <ChevronLeft size={20} />
        </Link>
        <h1 className="text-sm font-bold uppercase tracking-widest text-slate-800">Anotador Universal</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6 border-b-2 border-slate-400 pb-1">
          <label className="text-lg text-slate-500">¿Hasta cuántos puntos se juega?</label>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full bg-transparent text-3xl font-bold text-blue-900 outline-none"
          />
        </div>

        <label className="text-lg text-slate-500">Jugadores</label>
        {names.map((name, i) => (
          <div key={i} className="mb-2 flex items-center gap-2 border-b border-dashed border-slate-400 pb-1">
            <input
              type="text"
              value={name}
              onChange={(e) => updateName(i, e.target.value)}
              placeholder={`Jugador ${i + 1}`}
              className="flex-1 bg-transparent text-2xl text-blue-900 outline-none placeholder:text-slate-400"
            />
            {names.length > 2 && (
              <button onClick={() => removePlayerField(i)} className="font-sans text-lg text-red-500">
                ×
              </button>
            )}
          </div>
        ))}
        <button onClick={addPlayerField} className="mt-2 text-lg text-slate-500 underline decoration-dashed">
          + agregar jugador
        </button>

        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="mt-8 w-full border-2 border-slate-700 bg-transparent py-3 font-sans text-sm font-bold uppercase tracking-wider text-slate-700 disabled:opacity-30"
        >
          Empezar partida
        </button>
      </div>
    </div>
  );
}

function RoundEntryForm({
  players,
  onConfirm,
}: {
  players: UniversalPlayer[];
  onConfirm: (pointsByPlayer: Record<string, number>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});

  const updateValue = (playerId: string, value: string) => {
    setValues((prev) => ({ ...prev, [playerId]: value }));
  };

  const handleConfirm = () => {
    const pointsByPlayer: Record<string, number> = {};
    players.forEach((p) => {
      const raw = values[p.id];
      const parsed = raw ? parseInt(raw, 10) : 0;
      pointsByPlayer[p.id] = Number.isNaN(parsed) ? 0 : parsed;
    });
    onConfirm(pointsByPlayer);
    setValues({});
  };

  return (
    <div className="border-2 border-dashed border-slate-400 p-3">
      <h2 className="mb-2 font-sans text-[10px] font-bold uppercase tracking-widest text-slate-500">
        Cargar ronda
      </h2>
      <div className="flex flex-wrap gap-3">
        {players.map((p) => (
          <div key={p.id} className="flex items-center gap-1">
            <span className="text-xl text-slate-600">{p.name}:</span>
            <input
              type="number"
              inputMode="numeric"
              value={values[p.id] ?? ''}
              onChange={(e) => updateValue(p.id, e.target.value)}
              placeholder="0"
              className="w-14 border-b-2 border-slate-400 bg-transparent text-center text-xl text-blue-900 outline-none"
            />
          </div>
        ))}
      </div>
      <button
        onClick={handleConfirm}
        className="mt-3 w-full border-2 border-slate-700 py-1.5 font-sans text-xs font-bold uppercase tracking-wider text-slate-700"
      >
        Confirmar ronda
      </button>
    </div>
  );
}

// La tabla principal: columnas = jugadores, filas = rondas, como una planilla a mano
function ScoreTable({
  players,
  rounds,
  totals,
}: {
  players: UniversalPlayer[];
  rounds: RoundEntry[];
  totals: Record<string, number>;
}) {
  return (
    <div className="overflow-x-auto border-2 border-slate-700">
      <table className="w-full min-w-full text-center">
        <thead>
          <tr className="border-b-2 border-slate-700">
            <th className="w-10 border-r-2 border-slate-700 py-2 font-sans text-[10px] uppercase text-slate-500">
              #
            </th>
            {players.map((p) => (
              <th key={p.id} className="min-w-[4.5rem] border-r border-dashed border-slate-400 py-2 text-2xl last:border-r-0">
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rounds.map((round) => (
            <tr key={round.id} className="border-b border-dashed border-slate-400">
              <td className="border-r-2 border-slate-700 font-sans text-xs text-slate-400">
                {round.roundNumber}
              </td>
              {players.map((p) => {
                const pts = round.pointsByPlayer[p.id] ?? 0;
                return (
                  <td key={p.id} className="border-r border-dashed border-slate-400 py-1.5 text-xl text-blue-900 last:border-r-0">
                    {pts > 0 ? `+${pts}` : pts}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr className="border-t-2 border-slate-700">
            <td className="border-r-2 border-slate-700 py-2 font-sans text-[10px] uppercase text-slate-500">
              Σ
            </td>
            {players.map((p) => (
              <td key={p.id} className="border-r border-dashed border-slate-400 py-2 last:border-r-0">
                <span className="inline-block -rotate-1 rounded-sm bg-yellow-300/70 px-2 py-0.5 text-3xl font-bold text-blue-950 shadow-[0_0_0_2px_rgba(253,224,71,0.4)]">
                  {totals[p.id] ?? 0}
                </span>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function UniversalUpBoard() {
  const state = useUniversalUpStore();
  const { players, rounds, configured, setup, addRound, reset } = state;
  const winners = getUniversalUpWinners(state);

  if (!configured) {
    return <SetupForm onSubmit={setup} />;
  }

  const totals = Object.fromEntries(players.map((p) => [p.id, p.score]));

  return (
    <div className="flex h-full w-full flex-col font-handwriting text-lg text-slate-800" style={PAPER_BG}>
      <header className="flex flex-shrink-0 items-center justify-between border-b-2 border-slate-300 bg-[#fdfaf3]/80 px-5 pb-4 pt-10 font-sans backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Link href="/anotadores" className="rounded-none border border-slate-300 bg-slate-100 p-2 text-slate-700">
            <ChevronLeft size={20} />
          </Link>
          <h1 className="text-sm font-bold uppercase tracking-widest text-slate-800">Anotador Universal</h1>
        </div>
        <button onClick={reset} className="text-slate-500 hover:text-slate-800">
          <RotateCcw size={18} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-4">
          {winners.length > 0 && (
            <div className="border-2 border-green-700 bg-green-50 p-3 text-center text-2xl text-green-800">
              ¡{winners.map((w) => w.name).join(' y ')} llegó{winners.length > 1 ? 'aron' : ''} a {state.target}! 🎉
            </div>
          )}

          <ScoreTable players={players} rounds={rounds} totals={totals} />

          <RoundEntryForm players={players} onConfirm={addRound} />
        </div>
      </div>
    </div>
  );
}