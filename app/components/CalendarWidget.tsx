'use client';

import { useEffect, useState } from 'react';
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

    // Si hay una sola cuenta, usamos esa directo; con varias, preguntamos cuál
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

  if (loading) {
    return (
      <div className="rounded-2xl border border-black/10 p-4 text-sm text-foreground/50">
        Cargando calendario…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 p-4">
        <p className="text-sm text-foreground/60">{error}</p>
        <button onClick={load} className="text-sm font-medium underline">
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground/60">
          Calendario
        </h2>
        <div className="flex gap-3">
          {accounts.length > 0 && (
            <button onClick={handleQuickCreate} className="text-sm font-medium underline">
              + Nuevo
            </button>
          )}
          <a href="/api/integrations/google/connect" className="text-sm font-medium underline">
            + Conectar cuenta
          </a>
        </div>
      </div>

      {accounts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {accounts.map((acc) => (
            <span
              key={acc.id}
              className="flex items-center gap-1.5 rounded-full border border-black/10 px-2.5 py-1 text-xs"
            >
              {acc.label}
              <button
                onClick={() => handleDisconnect(acc.id)}
                aria-label={`Desconectar ${acc.label}`}
                className="text-foreground/40 hover:text-foreground/70"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {accounts.length === 0 ? (
        <p className="text-sm text-foreground/50">No tenés ninguna cuenta de Google conectada</p>
      ) : events.length === 0 ? (
        <p className="text-sm text-foreground/50">No tenés eventos próximos</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {events.map((event) => (
            <li key={`${event.connectedAccountId}-${event.id}`} className="text-sm">
              <a href={event.htmlLink} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">
                {event.summary}
              </a>
              <p className="text-xs text-foreground/50">
                {new Date(event.start).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}
                {' · '}
                {event.accountLabel}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}