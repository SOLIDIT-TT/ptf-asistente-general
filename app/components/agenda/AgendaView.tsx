'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, MapPin, Plus, RefreshCw } from 'lucide-react';
import { accountColor, type AccountColor } from '@/lib/agendaColors';
import NewEventDialog from './NewEventDialog';
import { listConnectedAccountsAction, listEventsInRangeAction } from '@/app/actions/calendar';
import type { RangeEvent } from '@/lib/services/googlecalendar.service';
import {
  addDays,
  addMonths,
  isSameDay,
  monthGrid,
  overlapsDay,
  parseEventDate,
  startOfDay,
  startOfWeek,
  weekDays,
} from '@/lib/agendaDates';

type View = 'month' | 'week' | 'list';

interface Account {
  id: string;
  label: string;
  googleEmail?: string;
}

interface AgendaEvent extends RangeEvent {
  s: Date;
  e: Date;
}

const VIEWS: { id: View; label: string }[] = [
  { id: 'month', label: 'Mes' },
  { id: 'week', label: 'Semana' },
  { id: 'list', label: 'Próximos' },
];

const LIST_DAYS = 30;
const WEEKDAY_INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];


const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-AR', opts);
const timeFmt = fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); // 18:30, no 06:30 p. m.
const monthTitleFmt = fmt({ month: 'long', year: 'numeric' });
const dayTitleFmt = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const shortDayFmt = fmt({ day: 'numeric', month: 'short' });
const weekdayShortFmt = fmt({ weekday: 'short' });

function rangeFor(view: View, anchor: Date, today: Date): [Date, Date] {
  if (view === 'month') {
    const grid = monthGrid(anchor);
    return [grid[0], addDays(grid[41], 1)];
  }
  if (view === 'week') {
    const start = startOfWeek(anchor);
    return [start, addDays(start, 7)];
  }
  return [startOfDay(today), addDays(startOfDay(today), LIST_DAYS)];
}

function titleFor(view: View, anchor: Date) {
  if (view === 'month') return monthTitleFmt.format(anchor);
  if (view === 'week') {
    const days = weekDays(anchor);
    return `${shortDayFmt.format(days[0])} – ${shortDayFmt.format(days[6])}`;
  }
  return `Próximos ${LIST_DAYS} días`;
}

function dayLabel(day: Date, today: Date) {
  if (isSameDay(day, today)) return 'Hoy';
  if (isSameDay(day, addDays(today, 1))) return 'Mañana';
  const label = dayTitleFmt.format(day);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** "10:00 – 11:30", "Todo el día" o, si dura varios días, "Hasta 27 dic". */
function whenLabel(ev: AgendaEvent, day: Date) {
  // En los de día completo, `end` es el día siguiente al último (exclusivo)
  const lastDay = ev.allDay ? addDays(ev.e, -1) : ev.e;
  const multiDay = !isSameDay(ev.s, lastDay);
  if (ev.allDay) return multiDay ? `Hasta ${shortDayFmt.format(lastDay)}` : 'Todo el día';
  if (multiDay) {
    if (isSameDay(day, ev.s)) return `Desde ${timeFmt.format(ev.s)}`;
    if (isSameDay(day, lastDay)) return `Hasta ${timeFmt.format(ev.e)}`;
    return 'Todo el día';
  }
  return `${timeFmt.format(ev.s)} – ${timeFmt.format(ev.e)}`;
}

export default function AgendaView() {
  const [today] = useState(() => startOfDay(new Date()));
  const [view, setView] = useState<View>('month');
  const [anchor, setAnchor] = useState(today);
  const [selected, setSelected] = useState(today);

  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const requestId = useRef(0);

  // Recordamos la última vista elegida en este dispositivo
  useEffect(() => {
    try {
      const saved = localStorage.getItem('agenda-view') as View | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved && VIEWS.some((v) => v.id === saved)) setView(saved);
    } catch {}
  }, []);

  const changeView = (v: View) => {
    setView(v);
    try {
      localStorage.setItem('agenda-view', v);
    } catch {}
  };

  const [rangeStart, rangeEnd] = useMemo(() => rangeFor(view, anchor, today), [view, anchor, today]);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const accs = accounts ?? (await listConnectedAccountsAction());
      if (id !== requestId.current) return;
      if (!accounts) setAccounts(accs);
      if (accs.length === 0) {
        setEvents([]);
        return;
      }
      const res = await listEventsInRangeAction(rangeStart.toISOString(), rangeEnd.toISOString());
      if (id !== requestId.current) return; // llegó tarde: el usuario ya cambió de mes
      setEvents(res.events.map((ev) => ({ ...ev, s: parseEventDate(ev.start), e: parseEventDate(ev.end) })));
      setFailed(res.failedAccounts);
    } catch {
      if (id === requestId.current) setError('No se pudo cargar la agenda.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [accounts, rangeStart, rangeEnd]);

  // Solo recargamos cuando cambia el rango, no cuando llegan las cuentas
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeStart.getTime(), rangeEnd.getTime()]);

  const colorOf = useMemo(() => {
    const map = new Map<string, AccountColor>();
    (accounts ?? []).forEach((a, i) => map.set(a.id, accountColor(i)));
    return (id: string) => map.get(id) ?? accountColor(0);
  }, [accounts]);

  const visible = useMemo(() => events.filter((ev) => !hidden.has(ev.connectedAccountId)), [events, hidden]);
  const eventsOn = useCallback((day: Date) => visible.filter((ev) => overlapsDay(ev.s, ev.e, day)), [visible]);

  const move = (dir: -1 | 1) => {
    const next = view === 'month' ? addMonths(anchor, dir) : addDays(anchor, 7 * dir);
    setAnchor(next);
    setSelected(view === 'month' ? new Date(next.getFullYear(), next.getMonth(), 1) : startOfWeek(next));
  };

  const goToday = () => {
    setAnchor(today);
    setSelected(today);
  };

  const toggleAccount = (id: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // ---- Sin cuentas conectadas ----
  if (accounts && accounts.length === 0) {
    return (
      <div className="card flex flex-col items-start gap-3 p-5">
        <h2 className="font-display text-xl font-semibold">Conectá tu agenda</h2>
        <p className="text-[15px] text-muted">
          Para ver tus eventos acá, conectá una o más cuentas de Google. Se muestran todas juntas, cada una con su color.
        </p>
        <a
          href="/api/integrations/google/connect"
          className="rounded-[4px] border-[1.5px] border-ink bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-strong"
        >
          Conectar Google Calendar
        </a>
      </div>
    );
  }

  const title = titleFor(view, anchor);

  return (
    <div className="flex flex-col gap-4">
      {/* VISTA */}
      <div role="group" aria-label="Vista" className="grid grid-cols-3 rounded-[4px] border-[1.5px] border-ink bg-surface p-1">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => changeView(v.id)}
            className={`h-10 rounded-[2px] text-sm font-semibold transition-colors ${
              view === v.id ? 'bg-accent text-on-accent' : 'text-ink hover:bg-accent-soft'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* NAVEGACIÓN */}
      <div className="flex items-center gap-2">
        {view !== 'list' && (
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label={view === 'month' ? 'Mes anterior' : 'Semana anterior'}
            className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink hover:bg-surface"
          >
            <ChevronLeft size={20} />
          </button>
        )}
        <h2 aria-live="polite" className="flex-1 font-display text-xl font-semibold first-letter:uppercase">
          {title}
        </h2>
        {loading && <RefreshCw size={16} className="animate-spin text-muted" aria-label="Cargando" />}
        {view !== 'list' && (
          <>
            <button
              type="button"
              onClick={goToday}
              className="h-11 rounded-[4px] border-[1.5px] border-ink px-3 text-sm font-semibold hover:bg-surface"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label={view === 'month' ? 'Mes siguiente' : 'Semana siguiente'}
              className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink hover:bg-surface"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {/* NUEVO EVENTO: arranca en el día elegido (en Mes) o en hoy */}
      <button
        type="button"
        onClick={() => setCreating(true)}
        className="flex h-12 items-center justify-center gap-2 rounded-[4px] border-[1.5px] border-ink bg-accent font-semibold text-on-accent shadow-[3px_3px_0_var(--shadow)] transition-all hover:bg-accent-strong active:translate-x-[2px] active:translate-y-[2px] active:shadow-none sm:self-start sm:px-5"
      >
        <Plus size={18} /> Nuevo evento
      </button>

      {/* CUENTAS (tocá una para ocultarla o mostrarla) */}
      {accounts && accounts.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {accounts.map((acc) => {
            const off = hidden.has(acc.id);
            return (
              <button
                key={acc.id}
                type="button"
                aria-pressed={!off}
                onClick={() => toggleAccount(acc.id)}
                className={`flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm transition-opacity ${
                  off ? 'border-dashed border-line text-muted opacity-70' : 'border-ink'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${off ? 'bg-line' : colorOf(acc.id).dot}`} />
                {acc.label}
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p className="text-[15px] text-muted">
          {error}{' '}
          <button onClick={load} className="font-semibold text-accent underline underline-offset-2">
            Reintentar
          </button>
        </p>
      )}
      {failed.length > 0 && !error && (
        <p className="text-sm text-muted">
          No se pudo leer: {failed.join(', ')}. Probá desconectarla y volver a conectarla desde el inicio.
        </p>
      )}

      {view === 'month' && (
        <MonthView
          anchor={anchor}
          today={today}
          selected={selected}
          onSelect={setSelected}
          eventsOn={eventsOn}
          colorOf={colorOf}
        />
      )}
      {view === 'week' && <WeekView anchor={anchor} today={today} eventsOn={eventsOn} colorOf={colorOf} />}
      {view === 'list' && (
        <ListView today={today} eventsOn={eventsOn} colorOf={colorOf} loading={loading} />
      )}

      {accounts && accounts.length > 0 && (
        <NewEventDialog
          open={creating}
          onClose={() => setCreating(false)}
          onCreated={load}
          accounts={accounts}
          defaultDate={
            view === 'month'
              ? selected
              : view === 'week' && !isSameDay(startOfWeek(anchor), startOfWeek(today))
              ? startOfWeek(anchor) // mirando otra semana: arranca en su lunes
              : today
          }
        />
      )}
    </div>
  );
}

type ColorOf = (id: string) => AccountColor;
type EventsOn = (day: Date) => AgendaEvent[];

// ---------------------------------------------------------------------------
// MES
// ---------------------------------------------------------------------------

function MonthView({
  anchor,
  today,
  selected,
  onSelect,
  eventsOn,
  colorOf,
}: {
  anchor: Date;
  today: Date;
  selected: Date;
  onSelect: (d: Date) => void;
  eventsOn: EventsOn;
  colorOf: ColorOf;
}) {
  const grid = monthGrid(anchor);
  const selectedEvents = eventsOn(selected);

  return (
    <>
      <div className="card overflow-hidden p-0">
        <div className="grid grid-cols-7 border-b-[1.5px] border-ink">
          {WEEKDAY_INITIALS.map((d, i) => (
            <span key={i} className="py-2 text-center text-xs font-semibold uppercase tracking-wide text-muted">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {grid.map((day, i) => {
            const inMonth = day.getMonth() === anchor.getMonth();
            const isToday = isSameDay(day, today);
            const isSelected = isSameDay(day, selected);
            const dayEvents = eventsOn(day);
            return (
              <button
                key={i}
                type="button"
                onClick={() => onSelect(day)}
                aria-label={`${dayTitleFmt.format(day)}, ${dayEvents.length} ${dayEvents.length === 1 ? 'evento' : 'eventos'}`}
                aria-pressed={isSelected}
                className={`flex min-h-16 flex-col items-stretch gap-1 border-line p-1 text-left transition-colors md:min-h-24 ${
                  i % 7 !== 6 ? 'border-r' : ''
                } ${i < 35 ? 'border-b' : ''} ${isSelected ? 'bg-accent-soft' : 'hover:bg-paper'}`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center self-center rounded-full text-sm tabular-nums md:self-start ${
                    isToday ? 'bg-accent font-semibold text-on-accent' : inMonth ? 'text-ink' : 'text-muted/60'
                  }`}
                >
                  {day.getDate()}
                </span>

                {/* Celu: puntos de color. Pantalla grande: títulos. */}
                <span className="flex flex-wrap justify-center gap-1 md:hidden">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <span key={ev.connectedAccountId + ev.id} className={`h-1.5 w-1.5 rounded-full ${colorOf(ev.connectedAccountId).dot}`} />
                  ))}
                </span>
                <span className="hidden flex-col gap-0.5 md:flex">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <span
                      key={ev.connectedAccountId + ev.id}
                      className={`truncate border-l-[3px] bg-paper px-1 text-[11px] leading-4 ${colorOf(ev.connectedAccountId).bar} ${
                        inMonth ? '' : 'opacity-60'
                      }`}
                    >
                      {!ev.allDay && isSameDay(ev.s, day) && <span className="tabular-nums text-muted">{timeFmt.format(ev.s)} </span>}
                      {ev.summary}
                    </span>
                  ))}
                  {dayEvents.length > 3 && <span className="px-1 text-[11px] text-muted">+{dayEvents.length - 3} más</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="font-display text-lg font-semibold">{dayLabel(selected, today)}</h3>
        <DayEvents day={selected} events={selectedEvents} colorOf={colorOf} emptyText="Nada agendado este día." />
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------
// SEMANA
// ---------------------------------------------------------------------------

function WeekView({ anchor, today, eventsOn, colorOf }: { anchor: Date; today: Date; eventsOn: EventsOn; colorOf: ColorOf }) {
  return (
    <div className="grid gap-3 md:grid-cols-7 md:gap-2">
      {weekDays(anchor).map((day) => {
        const isToday = isSameDay(day, today);
        const dayEvents = eventsOn(day);
        return (
          <section key={day.toISOString()} className={`card flex flex-col p-0 ${isToday ? 'ring-2 ring-accent ring-offset-2 ring-offset-paper' : ''}`}>
            <header className="flex items-baseline gap-2 border-b border-line px-3 py-2 md:flex-col md:gap-0">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">{weekdayShortFmt.format(day)}</span>
              <span className={`font-display text-lg font-semibold ${isToday ? 'text-accent' : ''}`}>{day.getDate()}</span>
              {isToday && <span className="text-xs font-semibold text-accent md:hidden">Hoy</span>}
            </header>
            <div className="flex flex-col p-1">
              {dayEvents.length === 0 ? (
                <p className="px-2 py-2 text-sm text-muted">—</p>
              ) : (
                dayEvents.map((ev) => (
                  <a
                    key={ev.connectedAccountId + ev.id}
                    href={ev.htmlLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`m-1 flex flex-col border-l-[3px] bg-paper px-2 py-1.5 hover:bg-accent-soft ${colorOf(ev.connectedAccountId).bar}`}
                  >
                    <span className="text-xs tabular-nums text-muted">{whenLabel(ev, day)}</span>
                    <span className="break-words text-sm font-medium leading-snug">{ev.summary}</span>
                  </a>
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// PRÓXIMOS (lista)
// ---------------------------------------------------------------------------

function ListView({ today, eventsOn, colorOf, loading }: { today: Date; eventsOn: EventsOn; colorOf: ColorOf; loading: boolean }) {
  const days = Array.from({ length: LIST_DAYS }, (_, i) => addDays(today, i))
    .map((day) => ({ day, events: eventsOn(day) }))
    .filter((d) => d.events.length > 0);

  if (days.length === 0) {
    return <p className="text-[15px] text-muted">{loading ? 'Cargando…' : `No tenés nada agendado en los próximos ${LIST_DAYS} días.`}</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      {days.map(({ day, events }) => (
        <section key={day.toISOString()} className="flex flex-col gap-2">
          <h3 className="font-display text-lg font-semibold">{dayLabel(day, today)}</h3>
          <DayEvents day={day} events={events} colorOf={colorOf} emptyText="" />
        </section>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Lista de eventos de un día (la usan Mes y Próximos)
// ---------------------------------------------------------------------------

function DayEvents({ day, events, colorOf, emptyText }: { day: Date; events: AgendaEvent[]; colorOf: ColorOf; emptyText: string }) {
  if (events.length === 0) return <p className="text-[15px] text-muted">{emptyText}</p>;

  return (
    <ul className="card px-4 py-1">
      {events.map((ev) => (
        <li key={ev.connectedAccountId + ev.id} className="flex gap-3 border-b border-dashed border-line py-3 last:border-b-0">
          <span className={`mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full ${colorOf(ev.connectedAccountId).dot}`} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-sm tabular-nums text-muted">{whenLabel(ev, day)}</span>
            <a
              href={ev.htmlLink}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-1.5 text-base font-medium hover:underline"
            >
              <span className="break-words">{ev.summary}</span>
              <ExternalLink size={14} className="mt-1 flex-shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
            </a>
            <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
              <span>{ev.accountLabel}</span>
              {ev.location && (
                <span className="flex min-w-0 items-center gap-1">
                  <MapPin size={12} className="flex-shrink-0" />
                  <span className="truncate">{ev.location}</span>
                </span>
              )}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
