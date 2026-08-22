'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, Clock } from 'lucide-react';
import {
  listConnectedAccountsAction,
  listAllUpcomingEventsAction,
  disconnectAccountAction,
  createEventAction,
} from '@/app/actions/calendar';

interface ConnectedAccount {
  id: string;
  label: string;
  googleEmail: string;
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

const CARD =
  'flex flex-col h-full rounded-none border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-[4px_4px_0px_rgba(148,163,184,0.3)] dark:shadow-[4px_4px_0px_rgba(15,23,42,1)]';

export default function CalendarWidget() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const accs = await listConnectedAccountsAction();
      setAccounts(accs);
      if (accs.length > 0) {
        const evs = await listAllUpcomingEventsAction(5);
        setEvents(evs);
      } else {
        setEvents([]);
      }
    } catch {
      setError('No se pudo cargar el calendario');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleQuickCreate = async () => {
    if (accounts.length === 0) return;
    const summary = prompt('Título del evento:');
    if (!summary) return;

    let accountId = accounts[0].id;
    if (accounts.length > 1) {
      const labels = accounts.map((a, i) => `${i + 1}. ${a.label}`).join('\n');
      const choice = prompt(`¿En qué cuenta creamos el evento?\n${labels}`);
      const idx = parseInt(choice ?? '1', 10) - 1;
      accountId = accounts[idx]?.id ?? accounts[0].id;
    }

    const now = new Date();
    const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);

    await createEventAction(accountId, {
      summary,
      start: now.toISOString(),
      end: inOneHour.toISOString(),
    });
    load();
  };

  const handleDisconnect = async (accountId: string) => {
    if (!confirm('¿Desconectar esta cuenta de Google?')) return;
    await disconnectAccountAction(accountId);
    load();
  };

  return (
    <div className={CARD}>
      <header className="flex items-center justify-between border-b-2 border-slate-300 bg-slate-100 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
        <h3 className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-slate-600 dark:text-cyan-400">
          <CalendarDays size={14} /> AGENDA_GLOBAL
        </h3>
        <div className="flex items-center gap-2">
          {accounts.length > 0 && (
            <button onClick={handleQuickCreate} className="font-mono text-[10px] font-bold uppercase text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-cyan-400">
              + Nuevo
            </button>
          )}
          <a
            href="/api/integrations/google/connect"
            className="bg-slate-300 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-slate-700 dark:bg-slate-700 dark:text-slate-300"
          >
            + Conectar
          </a>
        </div>
      </header>

      <div className="flex flex-col gap-3 p-3">
        {loading ? (
          <p className="font-mono text-xs text-slate-500">Cargando…</p>
        ) : error ? (
          <div className="flex items-center justify-between">
            <p className="font-mono text-xs text-red-500">{error}</p>
            <button onClick={load} className="font-mono text-xs font-bold underline">
              Reintentar
            </button>
          </div>
        ) : (
          <>
            {accounts.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {accounts.map((acc) => (
                  <span
                    key={acc.id}
                    className="flex items-center gap-1.5 border border-slate-200 px-2 py-0.5 font-mono text-[10px] dark:border-slate-700"
                  >
                    {acc.label}
                    <button
                      onClick={() => handleDisconnect(acc.id)}
                      aria-label={`Desconectar ${acc.label}`}
                      className="text-slate-400 hover:text-red-500"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {accounts.length === 0 ? (
              <p className="font-mono text-xs text-slate-500">Sin cuentas conectadas</p>
            ) : events.length === 0 ? (
              <p className="font-mono text-xs text-slate-500">No tenés eventos próximos</p>
            ) : (
              events.slice(0, 3).map((event, i) => (
                <div
                  key={`${event.connectedAccountId}-${event.id}`}
                  className={`flex items-start gap-3 border-l-2 pl-2 ${i === 0 ? 'border-cyan-500' : 'border-slate-400 dark:border-slate-600'}`}
                >
                  <div className="flex-1">
                    <a href={event.htmlLink} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-slate-800 hover:underline dark:text-slate-200">
                      {event.summary}
                    </a>
                    <p className="mt-1 flex items-center gap-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      <Clock size={10} />
                      {new Date(event.start).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}
                      {' · '}
                      {event.accountLabel}
                    </p>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}