/**
 * Utilidades de fechas para la Agenda. Todo en la hora local del dispositivo.
 * Las semanas empiezan el lunes, como en Argentina.
 */

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

/** Lunes de la semana de `d`. */
export function startOfWeek(d: Date) {
  const day = (d.getDay() + 6) % 7; // lunes = 0 … domingo = 6
  return addDays(startOfDay(d), -day);
}

export function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * Google manda los eventos de día completo como "2026-12-24", sin hora.
 * `new Date("2026-12-24")` lo toma como medianoche UTC, que en Argentina es
 * el 23 a las 21 hs: el evento aparecería un día antes. Por eso las fechas
 * solas se arman a mano, en hora local.
 */
export function parseEventDate(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}

/** Las 6 semanas (42 días) que muestra la grilla del mes que contiene `d`. */
export function monthGrid(d: Date) {
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function weekDays(d: Date) {
  const start = startOfWeek(d);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** ¿El evento [start, end) toca el día `day`? Sirve para eventos de varios días. */
export function overlapsDay(start: Date, end: Date, day: Date) {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  // Un evento sin duración (empieza y termina igual) cuenta en su día
  const effectiveEnd = end > start ? end : new Date(start.getTime() + 1);
  return start < dayEnd && effectiveEnd > dayStart;
}
