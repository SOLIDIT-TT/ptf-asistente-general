'use server';

import { requireUserId } from '@/lib/requireAuth';
import * as calendarService from '@/lib/services/googlecalendar.service';

export async function listConnectedAccountsAction() {
  const userId = await requireUserId();
  return calendarService.listConnectedAccounts(userId);
}

export async function disconnectAccountAction(connectedAccountId: string) {
  const userId = await requireUserId();
  return calendarService.disconnectAccount(userId, connectedAccountId);
}

export async function renameConnectedAccountAction(connectedAccountId: string, label: string) {
  const userId = await requireUserId();
  return calendarService.renameConnectedAccount(userId, connectedAccountId, label);
}

/** Trae eventos mezclados de todas las cuentas conectadas del usuario. */
export async function listAllUpcomingEventsAction(maxResultsPerAccount?: number) {
  const userId = await requireUserId();
  return calendarService.listUpcomingEventsAllAccounts(userId, maxResultsPerAccount);
}

// Tope para que nadie pida, por ejemplo, diez años de eventos de una vez.
const MAX_RANGE_DAYS = 62;

/** Eventos de todas las cuentas entre dos fechas (ISO). Lo usa el módulo Agenda. */
export async function listEventsInRangeAction(timeMin: string, timeMax: string) {
  const userId = await requireUserId();
  const from = new Date(timeMin);
  const to = new Date(timeMax);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to <= from) {
    throw new Error('INVALID_RANGE');
  }
  if (to.getTime() - from.getTime() > MAX_RANGE_DAYS * 24 * 60 * 60 * 1000) {
    throw new Error('RANGE_TOO_LONG');
  }
  return calendarService.listEventsInRangeAllAccounts(userId, from.toISOString(), to.toISOString());
}

export async function createEventAction(
  connectedAccountId: string,
  data: { summary: string; description?: string; start: string; end: string }
) {
  const userId = await requireUserId();
  return calendarService.createEvent(userId, connectedAccountId, data);
}

export async function updateEventAction(
  connectedAccountId: string,
  eventId: string,
  data: Partial<{ summary: string; description: string; start: string; end: string }>
) {
  const userId = await requireUserId();
  return calendarService.updateEvent(userId, connectedAccountId, eventId, data);
}

export async function deleteEventAction(connectedAccountId: string, eventId: string) {
  const userId = await requireUserId();
  return calendarService.deleteEvent(userId, connectedAccountId, eventId);
}
