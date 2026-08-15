'use client';

import { useState } from 'react';
import {
  useUniversalDownStore,
  getUniversalDownWinners,
} from '@/store/universalDownStore';

function SetupForm({ onSubmit }: { onSubmit: (names: string[], initialScore: number) => void }) {
  const [names, setNames] = useState(['', '']);
  const [initialScore, setInitialScore] = useState('100');

  const updateName = (index: number, value: string) => {
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  };

  const addPlayerField = () => setNames((prev) => [...prev, '']);

  const removePlayerField = (index: number) => {
    setNames((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    const cleanNames = names.map((n) => n.trim()).filter(Boolean);
    const score = parseInt(initialScore, 10);
    if (cleanNames.length < 2 || Number.isNaN(score) || score <= 0) return;
    onSubmit(cleanNames, score);
  };

  const canSubmit =
    names.map((n) => n.trim()).filter(Boolean).length >= 2 &&
    !Number.isNaN(parseInt(initialScore, 10)) &&
    parseInt(initialScore, 10) > 0;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
      <header className="text-center">
        <h1 className="text-2xl font-bold">Anotador Regresivo</h1>
        <p className="text-sm text-foreground/60">Configurá jugadores y puntaje inicial</p>
      </header>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-foreground/70">¿Desde cuántos puntos se empieza?</label>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          value={initialScore}
          onChange={(e) => setInitialScore(e.target.value)}
          className="rounded-lg border border-black/20 bg-transparent px-3 py-2"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-foreground/70">Jugadores</label>
        {names.map((name, i) => (
          <div key={i} className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => updateName(i, e.target.value)}
              placeholder={`Jugador ${i + 1}`}
              className="flex-1 rounded-lg border border-black/20 bg-transparent px-3 py-2"
            />
            {names.length > 2 && (
              <button
                onClick={() => removePlayerField(i)}
                aria-label={`Quitar jugador ${i + 1}`}
                className="rounded-lg border border-black/20 px-3 text-lg"
              >
                ×
              </button>
            )}
          </div>
        ))}
        <button
          onClick={addPlayerField}
          className="rounded-lg border border-dashed border-black/20 py-2 text-sm font-medium text-foreground/60"
        >
          + Agregar jugador
        </button>
      </div>

      <button
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="rounded-lg bg-foreground py-3 font-medium text-background disabled:opacity-40"
      >
        Empezar partida
      </button>
    </div>
  );
}

function PlayerRow({
  name,
  score,
  isWinner,
  onSubtract,
  onAdd,
}: {
  name: string;
  score: number;
  isWinner: boolean;
  onSubtract: () => void;
  onAdd: () => void;
}) {

  const commit = (sign: 1 | -1) => {
    sign === 1 ? onAdd() : onSubtract();

  };

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${
        isWinner ? 'border-green-500 bg-green-500/10' : 'border-black/10'
      }`}
    >
      <div className="flex flex-col">
        <span className="font-semibold">{name}</span>
        {isWinner && <span className="text-xs font-medium text-green-600">¡Llegó a 0! 🎉</span>}
      </div>
      <div className="flex items-center gap-2">
        <span className="w-12 text-right text-2xl font-bold tabular-nums">{score}</span>
        <button
          onClick={() => commit(-1)}
          className="rounded-lg bg-foreground px-3 py-1 font-medium text-background disabled:opacity-40"
          aria-label={`Restar puntos a ${name}`}
        >
          −
        </button>
        <button
          onClick={() => commit(1)}
          className="rounded-lg border border-black/20 px-3 py-1 font-medium disabled:opacity-40"
          aria-label={`Sumar puntos a ${name} (corrección)`}
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function UniversalDownBoard() {
  const state = useUniversalDownStore();
  const { players, configured, setup, subtractRoundPoints, addPlayer, reset } = state;
  const winners = getUniversalDownWinners(state);

  if (!configured) {
    return <SetupForm onSubmit={setup} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Anotador Regresivo</h1>
        <button onClick={reset} className="text-sm font-medium text-foreground/60 underline">
          Nueva partida
        </button>
      </header>

      <div className="flex flex-col gap-3">
        {players.map((player) => (
          <PlayerRow
            key={player.id}
            name={player.name}
            score={player.score}
            isWinner={winners.some((w) => w.id === player.id)}
            onSubtract={() => subtractRoundPoints(player.id, 1)}
            onAdd={() => subtractRoundPoints(player.id, -1)}
          />
        ))}
      </div>

      <MidGameAddPlayer onAdd={addPlayer} />
    </div>
  );
}

function MidGameAddPlayer({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState('');

  const handleAdd = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setName('');
  };

  return (
    <div className="flex gap-2">
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        placeholder="Sumar jugador a la partida"
        className="flex-1 rounded-lg border border-dashed border-black/20 bg-transparent px-3 py-2 text-sm"
      />
      <button onClick={handleAdd} disabled={!name.trim()} className="rounded-lg border border-black/20 px-4 text-sm disabled:opacity-40">
        Agregar
      </button>
    </div>
  );
}