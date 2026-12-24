'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import {
  listConnectedAccountsAction,
  listAllUpcomingEventsAction,
  disconnectAccountAction,
} from '@/app/actions/calendar';
import NewEventDialog from './agenda/NewEventDialog';

interface ConnectedAccount {
  id: string;
  label: string;
  googleEmail?: string;
}

interface CalendarEvent {
  id: string;
  summary: string;
  start: string;
  end: string;
  htmlLink: string;
  accountLabel: string;
  connectedAccountId: string;
}

function formatTime(start: string) {
  // Los eventos de "todo el día" vienen como fecha sola (2026-12-19), sin hora
  if (!start.includes('T')) return 'Todo el día';
  return new Date(start).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}

/** "Para hoy": los eventos que faltan del día, de todas las cuentas de Google conectadas. */
export default function CalendarWidget() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  // Fijo mientras el componente vive: el formulario se arma con este día
  const [today] = useState(() => new Date());

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const accs = await listConnectedAccountsAction();
      setAccounts(accs);
      setEvents(accs.length > 0 ? await listAllUpcomingEventsAction(5) : []);
    } catch {
      setError('No se pudo cargar la agenda.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDisconnect = async (account: ConnectedAccount) => {
    if (!confirm(`¿Desconectar ${account.label} de la agenda?`)) return;
    await disconnectAccountAction(account.id);
    load();
  };

  const note = 'py-3 text-[15px] text-muted';

  return (
    <section className="card px-[18px] pb-2 pt-4">
      <div className="flex items-baseline justify-between border-b-[1.5px] border-ink pb-2.5">
        <h2 className="font-display text-xl font-semibold">Para hoy</h2>
        {accounts.length > 0 && (
          <button onClick={() => setCreating(true)} className="text-sm font-semibold text-accent underline-offset-2 hover:underline">
            + Anotar
          </button>
        )}
      </div>

      {loading ? (
        <p className={note}>Cargando la agenda…</p>
      ) : error ? (
        <p className={note}>
          {error}{' '}
          <button onClick={load} className="font-semibold text-accent underline underline-offset-2">
            Reintentar
          </button>
        </p>
      ) : accounts.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-3">
          <p className="text-[15px] text-muted">Conectá tu cuenta de Google para ver acá los eventos del día.</p>
          <a
            href="/api/integrations/google/connect"
            className="rounded-[4px] bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            Conectar Google Calendar
          </a>
        </div>
      ) : (
        <>
          {events.length === 0 ? (
            <p className={note}>No te queda nada agendado para hoy.</p>
          ) : (
            <ul>
              {events.map((event) => (
                <li
                  key={`${event.connectedAccountId}-${event.id}`}
                  className="flex items-baseline gap-3.5 border-b border-dashed border-line py-3 last:border-b-0"
                >
                  <span className="w-[56px] flex-shrink-0 font-display text-[17px] font-semibold text-accent tabular-nums">
                    {formatTime(event.start)}
                  </span>
                  <a
                    href={event.htmlLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 flex-1 truncate text-base hover:underline"
                  >
                    {event.summary}
                  </a>
                  {accounts.length > 1 && <span className="flex-shrink-0 text-xs text-muted">{event.accountLabel}</span>}
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-line py-3">
            {accounts.map((acc) => (
              <span key={acc.id} className="flex items-center gap-1 rounded-full border border-line py-0.5 pl-2.5 pr-1 text-xs text-muted">
                {acc.label}
                <button
                  onClick={() => handleDisconnect(acc)}
                  aria-label={`Desconectar ${acc.label}`}
                  className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-accent-soft hover:text-ink"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <a href="/api/integrations/google/connect" className="text-xs font-semibold text-accent hover:underline">
              + Otra cuenta
            </a>
            <Link href="/agenda" className="ml-auto text-sm font-semibold text-accent hover:underline">
              Ver agenda →
            </Link>
          </div>
        </>
      )}
      {accounts.length > 0 && (
        <NewEventDialog
          open={creating}
          onClose={() => setCreating(false)}
          onCreated={load}
          accounts={accounts}
          defaultDate={today}
        />
      )}
    </section>
  );
}
