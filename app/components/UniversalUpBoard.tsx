'use client';

import { useState } from 'react';
import {
  useUniversalUpStore,
  getUniversalUpWinners,
  type RoundEntry,
  type UniversalPlayer,
} from '@/store/universalUpStore';

function SetupForm({ onSubmit }: { onSubmit: (names: string[], target: number) => void }) {
  const [names, setNames] = useState(['', '']);
  const [target, setTarget] = useState('100');

  const updateName = (index: number, value: string) => {
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  };

  const addPlayerField = () => setNames((prev) => [...prev, '']);

  const removePlayerField = (index: number) => {
    setNames((prev) => prev.filter((_, i) => i !== index));
  };

  const cleanNames = names.map((n) => n.trim()).filter(Boolean);
  const targetValue = parseInt(target, 10);
  const canSubmit = cleanNames.length >= 2 && !Number.isNaN(targetValue) && targetValue > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit(cleanNames, targetValue);
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
      <header className="text-center">
        <h1 className="text-2xl font-bold">Anotador Universal</h1>
        <p className="text-sm text-foreground/60">Configurá jugadores y puntaje objetivo</p>
      </header>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-foreground/70">¿Hasta cuántos puntos se juega?</label>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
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
    <div className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground/60">
        Cargar ronda
      </h2>

      {players.map((p) => (
        <div key={p.id} className="flex items-center justify-between gap-3">
          <span className="text-sm">{p.name}</span>
          <input
            type="number"
            inputMode="numeric"
            value={values[p.id] ?? ''}
            onChange={(e) => updateValue(p.id, e.target.value)}
            placeholder="0"
            className="w-20 rounded-lg border border-black/20 bg-transparent px-2 py-1 text-center"
          />
        </div>
      ))}

      <button
        onClick={handleConfirm}
        className="rounded-lg bg-foreground py-2 text-sm font-medium text-background"
      >
        Confirmar ronda
      </button>
    </div>
  );
}

function HistoryPanel({ rounds, players }: { rounds: RoundEntry[]; players: UniversalPlayer[] }) {
  if (rounds.length === 0) {
    return <p className="p-4 text-center text-sm text-foreground/50">Todavía no hay rondas cargadas.</p>;
  }

  return (
    <div className="flex flex-col gap-2 overflow-x-auto rounded-2xl border border-black/10 p-4">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="pb-2 text-left font-medium text-foreground/60">Ronda</th>
            {players.map((p) => (
              <th key={p.id} className="pb-2 text-right font-medium text-foreground/60">
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...rounds].reverse().map((round) => (
            <tr key={round.id} className="border-t border-black/5">
              <td className="py-1.5 text-foreground/60">#{round.roundNumber}</td>
              {players.map((p) => {
                const pts = round.pointsByPlayer[p.id] ?? 0;
                return (
                  <td key={p.id} className="py-1.5 text-right tabular-nums">
                    {pts > 0 ? `+${pts}` : pts}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function UniversalUpBoard() {
  const state = useUniversalUpStore();
  const { players, rounds, configured, setup, addRound, reset } = state;
  const winners = getUniversalUpWinners(state);
  const [showHistory, setShowHistory] = useState(false);

  if (!configured) {
    return <SetupForm onSubmit={setup} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Anotador Universal</h1>
        <button onClick={reset} className="text-sm font-medium text-foreground/60 underline">
          Nueva partida
        </button>
      </header>

      {winners.length > 0 && (
        <div className="rounded-xl bg-green-500/10 border border-green-500 p-4 text-center">
          <p className="font-bold text-green-600">
            ¡{winners.map((w) => w.name).join(' y ')} llegó{winners.length > 1 ? 'aron' : ''} a {state.target}! 🎉
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {players.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded-2xl border border-black/10 p-4">
            <span className="font-semibold">{p.name}</span>
            <span className="text-2xl font-bold tabular-nums">{p.score}</span>
          </div>
        ))}
      </div>

      <RoundEntryForm players={players} onConfirm={addRound} />

      <button
        onClick={() => setShowHistory((v) => !v)}
        className="rounded-lg border border-black/20 py-2 text-sm font-medium"
      >
        {showHistory ? 'Ocultar historial' : `Ver historial (${rounds.length} rondas)`}
      </button>

      {showHistory && <HistoryPanel rounds={rounds} players={players} />}

      <MidGameAddPlayer onAdd={state.addPlayer} />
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