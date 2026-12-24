/**
 * Racha semanal del gimnasio.
 *
 * Regla: una semana (de lunes a domingo, en hora argentina) "cuenta" si fuiste
 * al menos una vez. La racha es la cantidad de semanas seguidas que cuentan.
 * La semana actual todavía está en juego: si esta semana aún no fuiste, la
 * racha que venías haciendo sigue viva hasta el domingo.
 */

export const GYM_TZ = 'America/Argentina/Buenos_Aires';

/** "AAAA-MM-DD" del día de `date` en la zona horaria dada. */
export function dayKeyFor(date: Date, timeZone = GYM_TZ): string {
  // en-CA formatea justo como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** Convierte "AAAA-MM-DD" en una fecha UTC a medianoche (solo para hacer cuentas de días). */
function keyToUtc(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function utcToKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

/** El lunes ("AAAA-MM-DD") de la semana a la que pertenece el día `dayKey`. */
export function weekKeyFor(dayKey: string): string {
  const d = keyToUtc(dayKey);
  const offset = (d.getUTCDay() + 6) % 7; // lunes = 0 … domingo = 6
  d.setUTCDate(d.getUTCDate() - offset);
  return utcToKey(d);
}

export function addWeeks(weekKey: string, n: number): string {
  const d = keyToUtc(weekKey);
  d.setUTCDate(d.getUTCDate() + n * 7);
  return utcToKey(d);
}

export interface WeekSummary {
  /** Lunes de la semana, "AAAA-MM-DD" */
  weekKey: string;
  /** Cuántas veces fuiste esa semana */
  count: number;
}

export interface StreakInfo {
  /** Semanas seguidas yendo, contando la actual si ya fuiste */
  current: number;
  /** La racha más larga que tuviste */
  best: number;
  /** Veces que fuiste esta semana */
  thisWeekCount: number;
  /** Las últimas `historyWeeks` semanas, de la más vieja a la actual */
  weeks: WeekSummary[];
}

export function computeStreak(dayKeys: string[], todayKey: string, historyWeeks = 8): StreakInfo {
  const countByWeek = new Map<string, number>();
  for (const key of new Set(dayKeys)) {
    const week = weekKeyFor(key);
    countByWeek.set(week, (countByWeek.get(week) ?? 0) + 1);
  }

  const thisWeek = weekKeyFor(todayKey);
  const thisWeekCount = countByWeek.get(thisWeek) ?? 0;

  // Racha actual: desde esta semana (si ya fuiste) o desde la anterior (si
  // todavía no, porque la semana no terminó), hacia atrás mientras haya semanas.
  let current = 0;
  let cursor = thisWeekCount > 0 ? thisWeek : addWeeks(thisWeek, -1);
  while (countByWeek.has(cursor)) {
    current++;
    cursor = addWeeks(cursor, -1);
  }

  // Mejor racha: recorremos las semanas con actividad en orden
  const sorted = [...countByWeek.keys()].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const week of sorted) {
    run = prev && addWeeks(prev, 1) === week ? run + 1 : 1;
    best = Math.max(best, run);
    prev = week;
  }

  const weeks: WeekSummary[] = [];
  for (let i = historyWeeks - 1; i >= 0; i--) {
    const weekKey = addWeeks(thisWeek, -i);
    weeks.push({ weekKey, count: countByWeek.get(weekKey) ?? 0 });
  }

  return { current, best, thisWeekCount, weeks };
}
