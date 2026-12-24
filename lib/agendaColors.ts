/**
 * Un color por cuenta de Google, en el orden en que se conectaron.
 * Lo comparten la Agenda, la tarjeta "Para hoy" y el formulario de eventos,
 * así cada cuenta se ve igual en todos lados.
 * Cada color tiene versión clara y oscura con buen contraste.
 */
export const ACCOUNT_PALETTE = [
  { dot: 'bg-accent', bar: 'border-l-accent', ring: 'border-accent' },
  { dot: 'bg-amber-600 dark:bg-amber-400', bar: 'border-l-amber-600 dark:border-l-amber-400', ring: 'border-amber-600 dark:border-amber-400' },
  { dot: 'bg-emerald-700 dark:bg-emerald-400', bar: 'border-l-emerald-700 dark:border-l-emerald-400', ring: 'border-emerald-700 dark:border-emerald-400' },
  { dot: 'bg-rose-700 dark:bg-rose-400', bar: 'border-l-rose-700 dark:border-l-rose-400', ring: 'border-rose-700 dark:border-rose-400' },
  { dot: 'bg-violet-700 dark:bg-violet-400', bar: 'border-l-violet-700 dark:border-l-violet-400', ring: 'border-violet-700 dark:border-violet-400' },
] as const;

export type AccountColor = (typeof ACCOUNT_PALETTE)[number];

export function accountColor(index: number): AccountColor {
  return ACCOUNT_PALETTE[((index % ACCOUNT_PALETTE.length) + ACCOUNT_PALETTE.length) % ACCOUNT_PALETTE.length];
}
