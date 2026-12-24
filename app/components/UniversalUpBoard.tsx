'use client';

import { useState } from 'react';
import { ChevronRight, Crown, RotateCcw, Undo2, X } from 'lucide-react';
import PageHeader from './PageHeader';
import {
  useUniversalUpStore,
  getUniversalUpWinners,
  type RoundEntry,
  type UniversalPlayer,
} from '@/store/universalUpStore';

const primaryButton =
  'flex h-[52px] items-center justify-center gap-2 rounded-[4px] border-[1.5px] border-ink bg-accent font-display text-lg font-semibold text-on-accent shadow-[3px_3px_0_var(--shadow)] transition-all hover:bg-accent-strong active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none';

// ---------------------------------------------------------------------------
// Configuración inicial
// ---------------------------------------------------------------------------

function SetupForm({ onSubmit }: { onSubmit: (names: string[], target: number) => void }) {
  const [names, setNames] = useState(['', '']);
  const [target, setTarget] = useState('100');

  const updateName = (index: number, value: string) => setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  const addPlayerField = () => setNames((prev) => [...prev, '']);
  const removePlayerField = (index: number) => setNames((prev) => prev.filter((_, i) => i !== index));

  const cleanNames = names.map((n) => n.trim()).filter(Boolean);
  const targetValue = parseInt(target, 10);
  const canSubmit = cleanNames.length >= 2 && !Number.isNaN(targetValue) && targetValue > 0;

  return (
    <div className="flex h-full w-full flex-col">
      <PageHeader title="Universal" backHref="/anotadores" backLabel="Volver a anotadores" />

      <div className="flex-1 overflow-y-auto px-5 pb-8 pt-2">
        <div className="card mx-auto flex w-full max-w-md flex-col gap-6 p-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="target" className="text-sm font-semibold">
              ¿Hasta cuántos puntos se juega?
            </label>
            <input
              id="target"
              type="number"
              inputMode="numeric"
              min={1}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="h-12 rounded-[4px] border-[1.5px] border-ink bg-paper px-3 font-display text-2xl font-semibold text-ink outline-none transition-colors focus:border-accent"
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">
              Jugadores <span className="font-normal text-muted">(mínimo 2)</span>
            </span>
            {names.map((name, i) => (
              <div key={i} className="flex gap-2">
                <label htmlFor={`player-${i}`} className="sr-only">
                  Jugador {i + 1}
                </label>
                <input
                  id={`player-${i}`}
                  type="text"
                  value={name}
                  onChange={(e) => updateName(i, e.target.value)}
                  placeholder={`Jugador ${i + 1}`}
                  className="h-12 min-w-0 flex-1 rounded-[4px] border border-line bg-paper px-3 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-accent"
                />
                {names.length > 2 && (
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
            <button
              onClick={addPlayerField}
              className="mt-1 h-11 rounded-[4px] border-[1.5px] border-dashed border-line text-sm font-semibold text-accent transition-colors hover:bg-accent-soft"
            >
              + Agregar jugador
            </button>
          </div>

          <button onClick={() => canSubmit && onSubmit(cleanNames, targetValue)} disabled={!canSubmit} className={primaryButton}>
            Empezar partida <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Posiciones: quién va ganando y cuánto le falta a cada uno
// ---------------------------------------------------------------------------

function Standings({ players, target }: { players: UniversalPlayer[]; target: number }) {
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const top = ranked[0]?.score ?? 0;

  return (
    <ol className="card flex flex-col px-4 py-1">
      {ranked.map((p, i) => {
        const leading = p.score === top && top > 0;
        const reached = p.score >= target;
        const pct = Math.max(0, Math.min(100, (p.score / target) * 100));
        const missing = target - p.score;
        return (
          <li key={p.id} className="flex flex-col gap-1.5 border-b border-dashed border-line py-3 last:border-b-0">
            <div className="flex items-baseline gap-3">
              <span className="w-5 text-sm tabular-nums text-muted">{i + 1}</span>
              <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-base font-semibold">
                {leading && <Crown size={16} className="flex-shrink-0 text-warm" aria-label="Va ganando" />}
                <span className="truncate">{p.name}</span>
              </span>
              <span className="font-display text-2xl font-semibold tabular-nums">{p.score}</span>
            </div>
            <div className="ml-8 flex items-center gap-3">
              <div
                className="h-2 flex-1 overflow-hidden rounded-full bg-paper ring-1 ring-line"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={target}
                aria-valuenow={p.score}
                aria-label={`Puntos de ${p.name}`}
              >
                <div className={`h-full rounded-full ${reached ? 'bg-warm' : 'bg-accent'}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="w-24 text-right text-xs text-muted">{reached ? '¡Llegó!' : `Faltan ${missing}`}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Cargar una ronda
// ---------------------------------------------------------------------------

function RoundEntryForm({
  players,
  roundNumber,
  onConfirm,
}: {
  players: UniversalPlayer[];
  roundNumber: number;
  onConfirm: (pointsByPlayer: Record<string, number>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const pointsByPlayer: Record<string, number> = {};
    players.forEach((p) => {
      const parsed = parseInt(values[p.id] ?? '', 10);
      pointsByPlayer[p.id] = Number.isNaN(parsed) ? 0 : parsed;
    });
    onConfirm(pointsByPlayer);
    setValues({});
  };

  return (
    <form onSubmit={handleConfirm} className="card flex flex-col gap-3 p-4">
      <h2 className="font-display text-xl font-semibold">Ronda {roundNumber}</h2>
      <div className="flex flex-col gap-2">
        {players.map((p) => (
          <div key={p.id} className="flex items-center gap-3">
            <label htmlFor={`pts-${p.id}`} className="min-w-0 flex-1 truncate text-base">
              {p.name}
            </label>
            <input
              id={`pts-${p.id}`}
              type="number"
              inputMode="numeric"
              value={values[p.id] ?? ''}
              onChange={(e) => setValues((prev) => ({ ...prev, [p.id]: e.target.value }))}
              placeholder="0"
              className="h-12 w-24 rounded-[4px] border border-line bg-paper px-3 text-right font-display text-xl font-semibold tabular-nums text-ink outline-none transition-colors placeholder:text-muted/50 focus:border-accent"
            />
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">Los vacíos cuentan como 0. Podés poner números negativos.</p>
      <button type="submit" className={primaryButton}>
        Sumar ronda
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Historial de rondas (planilla)
// ---------------------------------------------------------------------------

function RoundsTable({ players, rounds }: { players: UniversalPlayer[]; rounds: RoundEntry[] }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-center text-sm">
        <thead>
          <tr className="border-b-[1.5px] border-ink">
            <th scope="col" className="w-10 py-2 text-xs font-semibold text-muted">
              #
            </th>
            {players.map((p) => (
              <th key={p.id} scope="col" className="min-w-[4.5rem] truncate px-2 py-2 font-semibold">
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...rounds].reverse().map((round) => (
            <tr key={round.id} className="border-b border-dashed border-line last:border-b-0">
              <th scope="row" className="py-2 text-xs font-normal tabular-nums text-muted">
                {round.roundNumber}
              </th>
              {players.map((p) => {
                const pts = round.pointsByPlayer[p.id];
                return (
                  <td key={p.id} className="px-2 py-2 tabular-nums">
                    {pts === undefined ? <span className="text-muted">—</span> : pts > 0 ? `+${pts}` : pts}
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

// ---------------------------------------------------------------------------

export default function UniversalUpBoard() {
  const state = useUniversalUpStore();
  const { players, rounds, target, configured, setup, addRound, undoLastRound, reset } = state;
  const winners = getUniversalUpWinners(state);

  if (!configured) {
    return <SetupForm onSubmit={setup} />;
  }

  const handleReset = () => {
    if (confirm('¿Terminar esta partida y empezar una nueva? Se borran los puntos.')) reset();
  };

  return (
    <div className="flex h-full w-full flex-col">
      <PageHeader title="Universal" backHref="/anotadores" backLabel="Volver a anotadores">
        <button
          onClick={handleReset}
          aria-label="Nueva partida"
          title="Nueva partida"
          className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink transition-colors hover:bg-surface"
        >
          <RotateCcw size={18} />
        </button>
      </PageHeader>

      <div className="flex-1 overflow-y-auto px-5 pb-8 pt-2">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <p className="px-1 text-sm text-muted">
            Se juega a <strong className="font-semibold text-ink">{target}</strong> puntos ·{' '}
            {rounds.length === 0 ? 'todavía no hay rondas' : `${rounds.length} ${rounds.length === 1 ? 'ronda' : 'rondas'}`}
          </p>

          {winners.length > 0 && (
            <div role="status" className="rounded-[4px] border-[1.5px] border-ink bg-warm/15 px-4 py-3">
              <p className="font-display text-xl font-semibold">
                ¡{winners.map((w) => w.name).join(' y ')} {winners.length > 1 ? 'llegaron' : 'llegó'} a {target}!
              </p>
              <p className="text-sm text-muted">Podés seguir cargando rondas o empezar una partida nueva.</p>
            </div>
          )}

          <Standings players={players} target={target} />

          <RoundEntryForm players={players} roundNumber={rounds.length + 1} onConfirm={addRound} />

          {rounds.length > 0 && (
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-lg font-semibold">Rondas</h2>
                <button
                  onClick={undoLastRound}
                  className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                >
                  <Undo2 size={16} /> Deshacer la última
                </button>
              </div>
              <RoundsTable players={players} rounds={rounds} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
