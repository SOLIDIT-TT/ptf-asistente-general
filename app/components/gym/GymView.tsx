'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dumbbell, Flame, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  addGymSetAction,
  deleteGymSessionAction,
  deleteGymSetAction,
  getGymOverviewAction,
  startGymTodayAction,
} from '@/app/actions/gym';
import type { GymSetDTO, GymSessionDTO, PreviousExercise } from '@/lib/services/gym.service';
import type { StreakInfo } from '@/lib/gymStreak';

interface Overview {
  todayKey: string;
  streak: StreakInfo;
  today: GymSessionDTO | null;
  recent: GymSessionDTO[];
  exerciseNames: string[];
  previousByExercise: Record<string, PreviousExercise>;
}

const kgFmt = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
const formatWeight = (kg: number) => (kg === 0 ? 'Peso corporal' : `${kgFmt.format(kg)} kg`);
const formatSet = (s: { weightKg: number; reps: number }) => `${formatWeight(s.weightKg)} × ${s.reps}`;

/** "AAAA-MM-DD" → fecha local, para mostrarla */
const keyToDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const longDayFmt = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDayFmt = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Agrupa las series por ejercicio, respetando el orden en que se hicieron. */
function groupByExercise(sets: GymSetDTO[]) {
  const groups = new Map<string, GymSetDTO[]>();
  for (const set of sets) {
    const list = groups.get(set.exercise) ?? [];
    list.push(set);
    groups.set(set.exercise, list);
  }
  return [...groups.entries()].map(([exercise, list]) => ({ exercise, sets: list }));
}

export default function GymView() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getGymOverviewAction());
    } catch {
      setError('No se pudo cargar el gimnasio.');
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const start = async () => {
    setStarting(true);
    try {
      await startGymTodayAction();
      await load();
    } catch {
      setError('No se pudo arrancar la sesión de hoy.');
    } finally {
      setStarting(false);
    }
  };

  if (!data) {
    return (
      <p className="flex items-center gap-2 text-[15px] text-muted">
        {error ? (
          <>
            {error}{' '}
            <button onClick={load} className="font-semibold text-accent underline underline-offset-2">
              Reintentar
            </button>
          </>
        ) : (
          <>
            <Loader2 size={18} className="animate-spin" /> Cargando…
          </>
        )}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StreakCard streak={data.streak} />

      {error && <p className="text-sm font-medium text-red-700 dark:text-red-400">{error}</p>}

      {data.today ? (
        <TodaySession
          session={data.today}
          exerciseNames={data.exerciseNames}
          previousByExercise={data.previousByExercise}
          onChange={(today) =>
            setData((prev) =>
              prev
                ? {
                    ...prev,
                    today,
                    exerciseNames: Array.from(new Set([...today.sets.map((s) => s.exercise).reverse(), ...prev.exerciseNames])),
                  }
                : prev
            )
          }
          onError={setError}
        />
      ) : (
        <button
          onClick={start}
          disabled={starting}
          className="flex flex-col items-center gap-1 rounded-[4px] border-[1.5px] border-ink bg-accent px-5 py-5 text-on-accent shadow-[3px_3px_0_var(--shadow)] transition-all hover:bg-accent-strong active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-70"
        >
          <span className="flex items-center gap-2 font-display text-2xl font-semibold">
            {starting ? <Loader2 size={22} className="animate-spin" /> : <Dumbbell size={24} />}
            Ir al gimnasio
          </span>
          <span className="text-sm text-on-accent-muted">
            {data.streak.thisWeekCount > 0 ? 'Arranca la sesión de hoy' : 'Arranca la sesión de hoy y suma esta semana a tu racha'}
          </span>
        </button>
      )}

      {data.recent.length > 0 && <History sessions={data.recent} onDeleted={load} onError={setError} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Racha
// ---------------------------------------------------------------------------

function StreakCard({ streak }: { streak: StreakInfo }) {
  const { current, best, thisWeekCount, weeks } = streak;

  const status =
    thisWeekCount > 0
      ? `Esta semana ya fuiste ${thisWeekCount === 1 ? '1 vez' : `${thisWeekCount} veces`}.`
      : current > 0
      ? 'Esta semana todavía no fuiste: tenés hasta el domingo para mantener la racha.'
      : 'Andá esta semana para arrancar una racha nueva.';

  return (
    <section className="card flex flex-col gap-4 p-5">
      <div className="flex items-center gap-4">
        <div
          className={`flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full ${
            current > 0 ? 'bg-warm/20 text-warm' : 'bg-paper text-muted ring-1 ring-line'
          }`}
        >
          <Flame size={32} />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold uppercase tracking-[0.06em] text-muted">Racha</span>
          <span className="font-display text-3xl font-semibold leading-tight">
            {current} {current === 1 ? 'semana' : 'semanas'}
          </span>
          {best > current && <span className="text-sm text-muted">Tu mejor racha: {best} semanas</span>}
          {best > 0 && best === current && <span className="text-sm text-muted">¡Es tu mejor racha!</span>}
        </div>
      </div>

      <p className="text-[15px]">{status}</p>

      {/* Últimas 8 semanas: lleno = fuiste esa semana. La última es la actual. */}
      <ol className="grid grid-cols-8 gap-1.5" aria-label="Últimas 8 semanas">
        {weeks.map((w, i) => {
          const isCurrent = i === weeks.length - 1;
          const label = `Semana del ${shortDayFmt.format(keyToDate(w.weekKey))}: ${
            w.count === 0 ? 'no fuiste' : w.count === 1 ? 'fuiste 1 vez' : `fuiste ${w.count} veces`
          }`;
          return (
            <li key={w.weekKey} className="flex flex-col items-center gap-1" title={label} aria-label={label}>
              <span
                className={`flex aspect-square w-full items-center justify-center rounded-[4px] text-sm font-semibold tabular-nums ${
                  w.count > 0 ? 'bg-accent text-on-accent' : 'bg-paper text-muted ring-1 ring-line'
                } ${isCurrent ? 'outline outline-2 outline-offset-2 outline-ink' : ''}`}
              >
                {w.count > 0 ? w.count : ''}
              </span>
              <span className={`text-[10px] ${isCurrent ? 'font-semibold text-ink' : 'text-muted'}`}>
                {isCurrent ? 'Esta' : keyToDate(w.weekKey).getDate()}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Sesión de hoy: cargar series
// ---------------------------------------------------------------------------

function TodaySession({
  session,
  exerciseNames,
  previousByExercise,
  onChange,
  onError,
}: {
  session: GymSessionDTO;
  exerciseNames: string[];
  previousByExercise: Record<string, PreviousExercise>;
  onChange: (session: GymSessionDTO) => void;
  onError: (msg: string | null) => void;
}) {
  const [exercise, setExercise] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const repsRef = useRef<HTMLInputElement>(null);
  const exerciseRef = useRef<HTMLInputElement>(null);

  const groups = useMemo(() => groupByExercise(session.sets), [session.sets]);
  const previous = previousByExercise[exercise.trim().toLowerCase()];

  const save = async (data: { exercise: string; weightKg: number; reps: number }) => {
    setSaving(true);
    onError(null);
    try {
      const set = await addGymSetAction(session.id, data);
      onChange({ ...session, sets: [...session.sets, set] });
      return true;
    } catch {
      setFormError('No se pudo guardar la serie. Probá de nuevo.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = exercise.trim();
    // Acepta coma decimal: "57,5"
    const kg = weight.trim() === '' ? 0 : Number(weight.replace(',', '.'));
    const r = Number(reps);
    if (!name) return setFormError('Escribí el ejercicio.');
    if (!Number.isFinite(kg) || kg < 0 || kg > 1000) return setFormError('El peso tiene que ser un número entre 0 y 1000.');
    if (!Number.isInteger(r) || r < 1 || r > 1000) return setFormError('Las repeticiones tienen que ser un número entero, 1 o más.');
    setFormError(null);
    if (await save({ exercise: name, weightKg: kg, reps: r })) {
      // Dejamos ejercicio y peso (lo normal es repetirlos) y vaciamos reps
      setReps('');
      repsRef.current?.focus();
    }
  };

  const repeatLast = (sets: GymSetDTO[]) => {
    const last = sets[sets.length - 1];
    save({ exercise: last.exercise, weightKg: last.weightKg, reps: last.reps });
  };

  const removeSet = async (setId: string) => {
    onError(null);
    try {
      await deleteGymSetAction(setId);
      onChange({ ...session, sets: session.sets.filter((s) => s.id !== setId) });
    } catch {
      onError('No se pudo borrar la serie.');
    }
  };

  const pickExercise = (name: string) => {
    setExercise(name);
    const prev = previousByExercise[name.toLowerCase()];
    // Sugerimos el peso de la última serie que hiciste de ese ejercicio
    if (prev && weight === '') setWeight(String(prev.sets[prev.sets.length - 1].weightKg).replace('.', ','));
    exerciseRef.current?.blur();
  };

  const label = 'text-sm font-semibold';
  const input =
    'h-12 w-full min-w-0 rounded-[4px] border border-line bg-paper px-3 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-accent';

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-semibold">Hoy</h2>

      <form onSubmit={handleSubmit} noValidate className="card flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="gym-exercise" className={label}>
            Ejercicio
          </label>
          <input
            id="gym-exercise"
            ref={exerciseRef}
            list="gym-exercise-names"
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
            placeholder="Ej.: Press banca"
            autoComplete="off"
            maxLength={100}
            className={input}
          />
          <datalist id="gym-exercise-names">
            {exerciseNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          {previous && (
            <p className="text-sm text-muted">
              La última vez ({shortDayFmt.format(keyToDate(previous.dayKey))}): {previous.sets.map(formatSet).join(' · ')}
            </p>
          )}
          {!exercise && exerciseNames.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {exerciseNames.slice(0, 6).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => pickExercise(n)}
                  className="min-h-9 rounded-full border border-line px-3 text-sm transition-colors hover:border-ink hover:bg-accent-soft"
                >
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="gym-weight" className={label}>
              Peso (kg)
            </label>
            <input
              id="gym-weight"
              inputMode="decimal"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="0 = corporal"
              className={`${input} font-display text-lg font-semibold tabular-nums placeholder:font-sans placeholder:text-base placeholder:font-normal`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="gym-reps" className={label}>
              Repeticiones
            </label>
            <input
              id="gym-reps"
              ref={repsRef}
              type="number"
              inputMode="numeric"
              min={1}
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              placeholder="10"
              className={`${input} font-display text-lg font-semibold tabular-nums placeholder:font-sans placeholder:text-base placeholder:font-normal`}
            />
          </div>
        </div>

        {formError && (
          <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="flex h-12 items-center justify-center gap-2 rounded-[4px] border-[1.5px] border-ink bg-accent font-semibold text-on-accent shadow-[3px_3px_0_var(--shadow)] transition-all hover:bg-accent-strong active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-70"
        >
          {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />} Agregar serie
        </button>
      </form>

      {groups.length === 0 ? (
        <p className="px-1 text-[15px] text-muted">Todavía no cargaste series hoy. Ya cuenta para la racha igual.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {groups.map(({ exercise: name, sets }) => (
            <li key={name} className="card flex flex-col p-0">
              <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
                <h3 className="min-w-0 flex-1 truncate font-display text-lg font-semibold">{name}</h3>
                <span className="text-sm text-muted">
                  {sets.length} {sets.length === 1 ? 'serie' : 'series'}
                </span>
              </div>
              <ol className="flex flex-col px-2 py-1">
                {sets.map((s, i) => (
                  <li key={s.id} className="flex items-center gap-3 rounded-[4px] px-2">
                    <span className="w-5 text-sm tabular-nums text-muted">{i + 1}</span>
                    <span className="flex-1 py-2 text-base tabular-nums">{formatSet(s)}</span>
                    <button
                      type="button"
                      onClick={() => removeSet(s.id)}
                      aria-label={`Borrar serie ${i + 1} de ${name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-accent-soft hover:text-red-700 dark:hover:text-red-400"
                    >
                      <X size={16} />
                    </button>
                  </li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => repeatLast(sets)}
                disabled={saving}
                className="flex min-h-11 items-center justify-center gap-1.5 border-t border-dashed border-line text-sm font-semibold text-accent transition-colors hover:bg-accent-soft disabled:opacity-60"
              >
                <Plus size={16} /> Otra serie igual ({formatSet(sets[sets.length - 1])})
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Sesiones anteriores
// ---------------------------------------------------------------------------

function History({
  sessions,
  onDeleted,
  onError,
}: {
  sessions: GymSessionDTO[];
  onDeleted: () => void;
  onError: (msg: string | null) => void;
}) {
  const remove = async (s: GymSessionDTO) => {
    const day = longDayFmt.format(keyToDate(s.dayKey));
    if (!confirm(`¿Borrar la sesión del ${day}? Se borran sus series y deja de contar para la racha.`)) return;
    try {
      await deleteGymSessionAction(s.id);
      onDeleted();
    } catch {
      onError('No se pudo borrar la sesión.');
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-semibold">Sesiones anteriores</h2>
      <ul className="flex flex-col gap-2">
        {sessions.map((s) => {
          const groups = groupByExercise(s.sets);
          return (
            <li key={s.id}>
              <details className="card group p-0">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold">{capitalize(longDayFmt.format(keyToDate(s.dayKey)))}</span>
                    <span className="truncate text-sm text-muted">
                      {groups.length === 0 ? 'Sin series cargadas' : groups.map((g) => g.exercise).join(' · ')}
                    </span>
                  </div>
                  <span className="text-sm text-muted transition-transform group-open:rotate-90" aria-hidden="true">
                    ›
                  </span>
                </summary>
                <div className="flex flex-col gap-2 border-t border-line px-4 py-3">
                  {groups.map((g) => (
                    <div key={g.exercise} className="flex flex-col">
                      <span className="text-sm font-semibold">{g.exercise}</span>
                      <span className="text-sm tabular-nums text-muted">{g.sets.map(formatSet).join(' · ')}</span>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => remove(s)}
                    className="flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-red-700 hover:underline dark:text-red-400"
                  >
                    <Trash2 size={14} /> Borrar sesión
                  </button>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
