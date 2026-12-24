import prisma from '@/lib/prisma';
import { refreshGoogleAccessToken } from './googleOAuth.service';

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3';

/**
 * Devuelve un access_token válido para una cuenta conectada puntual,
 * refrescándolo si venció. `userId` se exige siempre para confirmar que la
 * cuenta conectada realmente pertenece a quien está pidiendo el token —
 * nunca confiamos en un connectedAccountId suelto sin ese chequeo.
 */
async function getValidAccessToken(userId: string, connectedAccountId: string): Promise<string> {
  const account = await prisma.connectedGoogleAccount.findFirst({
    where: { id: connectedAccountId, userId },
  });
  if (!account) throw new Error('CONNECTED_ACCOUNT_NOT_FOUND');

  const isExpired = account.expiresAt * 1000 < Date.now();
  if (!isExpired) return account.accessToken;

  const refreshed = await refreshGoogleAccessToken(account.refreshToken);

  await prisma.connectedGoogleAccount.update({
    where: { id: account.id },
    data: {
      accessToken: refreshed.access_token,
      expiresAt: Math.floor(Date.now() / 1000) + refreshed.expires_in,
      refreshToken: refreshed.refresh_token ?? account.refreshToken,
    },
  });

  return refreshed.access_token;
}

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: string;
  end: string;
  htmlLink: string;
  accountLabel: string;
  connectedAccountId: string;
}

export async function listConnectedAccounts(userId: string) {
  return prisma.connectedGoogleAccount.findMany({
    where: { userId },
    select: { id: true, label: true, googleEmail: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });
}

export async function disconnectAccount(userId: string, connectedAccountId: string) {
  await prisma.connectedGoogleAccount.deleteMany({
    where: { id: connectedAccountId, userId }, // scoped: no borra cuentas de otro usuario
  });
}

export async function renameConnectedAccount(userId: string, connectedAccountId: string, label: string) {
  await prisma.connectedGoogleAccount.updateMany({
    where: { id: connectedAccountId, userId },
    data: { label },
  });
}

/** Trae los eventos de HOY de UNA cuenta conectada puntual. */
export async function listUpcomingEvents(
  userId: string,
  connectedAccountId: string,
  maxResults = 10
): Promise<CalendarEvent[]> {
  const account = await prisma.connectedGoogleAccount.findFirst({
    where: { id: connectedAccountId, userId },
  });
  if (!account) throw new Error('CONNECTED_ACCOUNT_NOT_FOUND');

  const accessToken = await getValidAccessToken(userId, connectedAccountId);

  // Acotado al día de hoy: desde ahora mismo hasta las 23:59:59 (no desde
  // las 00:00, así no mezcla eventos de hoy que ya pasaron con los que
  // faltan). Usa la hora del propio contenedor — si el servidor no está en
  // horario de Argentina, este límite se corre en consecuencia.
  const now = new Date();
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: endOfDay.toISOString(),
    maxResults: maxResults.toString(),
    singleEvents: 'true',
    orderBy: 'startTime',
  });

  const res = await fetch(`${CALENDAR_API}/calendars/primary/events?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('CALENDAR_FETCH_FAILED');

  const data = await res.json();

  return (data.items ?? []).map((event: any) => ({
    id: event.id,
    summary: event.summary ?? '(Sin título)',
    description: event.description,
    start: event.start?.dateTime ?? event.start?.date,
    end: event.end?.dateTime ?? event.end?.date,
    htmlLink: event.htmlLink,
    accountLabel: account.label,
    connectedAccountId: account.id,
  }));
}

// ---------------------------------------------------------------------------
// Rango de fechas (módulo Agenda: vista mensual, semanal y lista)
// ---------------------------------------------------------------------------

export interface RangeEvent extends CalendarEvent {
  /** Evento de día completo: start/end vienen como fecha sola (AAAA-MM-DD) y end es exclusivo. */
  allDay: boolean;
  location?: string;
}

// Google devuelve como mucho 250 eventos por página; con 4 páginas cubrimos
// de sobra un mes cargado sin dejar que un calendario enorme cuelgue la vista.
const MAX_PAGES = 4;

/** Eventos de UNA cuenta entre timeMin y timeMax (ISO 8601). */
export async function listEventsInRange(
  userId: string,
  connectedAccountId: string,
  timeMin: string,
  timeMax: string
): Promise<RangeEvent[]> {
  const account = await prisma.connectedGoogleAccount.findFirst({
    where: { id: connectedAccountId, userId },
  });
  if (!account) throw new Error('CONNECTED_ACCOUNT_NOT_FOUND');

  const accessToken = await getValidAccessToken(userId, connectedAccountId);
  const events: RangeEvent[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const params = new URLSearchParams({
      timeMin,
      timeMax,
      maxResults: '250',
      singleEvents: 'true', // expande los eventos que se repiten
      orderBy: 'startTime',
    });
    if (pageToken) params.set('pageToken', pageToken);

    const res = await fetch(`${CALENDAR_API}/calendars/primary/events?${params}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error('CALENDAR_FETCH_FAILED');
    const data = await res.json();

    for (const event of data.items ?? []) {
      if (event.status === 'cancelled') continue;
      events.push({
        id: event.id,
        summary: event.summary ?? '(Sin título)',
        description: event.description,
        location: event.location,
        start: event.start?.dateTime ?? event.start?.date,
        end: event.end?.dateTime ?? event.end?.date,
        allDay: !event.start?.dateTime,
        htmlLink: event.htmlLink,
        accountLabel: account.label,
        connectedAccountId: account.id,
      });
    }

    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }

  return events;
}

/**
 * Eventos de TODAS las cuentas en el rango, mezclados y ordenados.
 * Si una cuenta falla (por ejemplo, se revocó el permiso), las demás se
 * muestran igual y esa cuenta vuelve en `failedAccounts`.
 */
export async function listEventsInRangeAllAccounts(userId: string, timeMin: string, timeMax: string) {
  const accounts = await listConnectedAccounts(userId);
  const results = await Promise.allSettled(
    accounts.map((acc) => listEventsInRange(userId, acc.id, timeMin, timeMax))
  );

  const events: RangeEvent[] = [];
  const failedAccounts: string[] = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') events.push(...r.value);
    else failedAccounts.push(accounts[i].label);
  });

  events.sort((a, b) => a.start.localeCompare(b.start));
  return { events, failedAccounts };
}

/** Trae y mezcla los próximos eventos de TODAS las cuentas conectadas del usuario. */
export async function listUpcomingEventsAllAccounts(userId: string, maxResultsPerAccount = 5) {
  const accounts = await listConnectedAccounts(userId);

  const results = await Promise.allSettled(
    accounts.map((acc) => listUpcomingEvents(userId, acc.id, maxResultsPerAccount))
  );

  return results
    .filter((r): r is PromiseFulfilledResult<CalendarEvent[]> => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
}

export interface NewEventData {
  summary: string;
  description?: string;
  location?: string;
  /**
   * Día completo: start/end son fechas "AAAA-MM-DD" y end es EXCLUSIVO (el día
   * siguiente al último), que es como lo pide Google.
   * Con horario: start/end son ISO 8601 con zona.
   */
  allDay?: boolean;
  start: string;
  end: string;
}

export async function createEvent(
  userId: string,
  connectedAccountId: string,
  data: NewEventData
): Promise<CalendarEvent> {
  const account = await prisma.connectedGoogleAccount.findFirst({
    where: { id: connectedAccountId, userId },
  });
  if (!account) throw new Error('CONNECTED_ACCOUNT_NOT_FOUND');

  const accessToken = await getValidAccessToken(userId, connectedAccountId);

  const res = await fetch(`${CALENDAR_API}/calendars/primary/events`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      summary: data.summary,
      description: data.description || undefined,
      location: data.location || undefined,
      start: data.allDay ? { date: data.start } : { dateTime: data.start },
      end: data.allDay ? { date: data.end } : { dateTime: data.end },
    }),
  });
  if (!res.ok) throw new Error('CALENDAR_CREATE_FAILED');

  const event = await res.json();
  return {
    id: event.id,
    summary: event.summary ?? '(Sin título)',
    description: event.description,
    start: event.start?.dateTime ?? event.start?.date,
    end: event.end?.dateTime ?? event.end?.date,
    htmlLink: event.htmlLink,
    accountLabel: account.label,
    connectedAccountId: account.id,
  };
}

export async function updateEvent(
  userId: string,
  connectedAccountId: string,
  eventId: string,
  data: Partial<{ summary: string; description: string; start: string; end: string }>
) {
  const accessToken = await getValidAccessToken(userId, connectedAccountId);

  const body: Record<string, unknown> = {};
  if (data.summary !== undefined) body.summary = data.summary;
  if (data.description !== undefined) body.description = data.description;
  if (data.start !== undefined) body.start = { dateTime: data.start };
  if (data.end !== undefined) body.end = { dateTime: data.end };

  const res = await fetch(`${CALENDAR_API}/calendars/primary/events/${eventId}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('CALENDAR_UPDATE_FAILED');
  return res.json();
}

export async function deleteEvent(userId: string, connectedAccountId: string, eventId: string) {
  const accessToken = await getValidAccessToken(userId, connectedAccountId);

  const res = await fetch(`${CALENDAR_API}/calendars/primary/events/${eventId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok && res.status !== 410) throw new Error('CALENDAR_DELETE_FAILED');
}