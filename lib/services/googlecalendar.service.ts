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

export async function createEvent(
  userId: string,
  connectedAccountId: string,
  data: { summary: string; description?: string; start: string; end: string }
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
      description: data.description,
      start: { dateTime: data.start },
      end: { dateTime: data.end },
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