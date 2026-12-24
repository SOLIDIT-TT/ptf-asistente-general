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

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Crea un evento en la cuenta elegida. Valida acá también (no solo en el
 * formulario), porque una server action se puede llamar directo.
 */
export async function createEventAction(connectedAccountId: string, data: calendarService.NewEventData) {
  const userId = await requireUserId();

  const summary = data.summary?.trim();
  if (!summary) throw new Error('SUMMARY_REQUIRED');

  if (data.allDay) {
    if (!DATE_ONLY.test(data.start) || !DATE_ONLY.test(data.end)) throw new Error('INVALID_DATE');
  } else if (Number.isNaN(Date.parse(data.start)) || Number.isNaN(Date.parse(data.end))) {
    throw new Error('INVALID_DATE');
  }
  // Las fechas "AAAA-MM-DD" se comparan bien como texto; las ISO, como fecha
  const endAfterStart = data.allDay ? data.end > data.start : Date.parse(data.end) > Date.parse(data.start);
  if (!endAfterStart) throw new Error('END_BEFORE_START');

  return calendarService.createEvent(userId, connectedAccountId, {
    summary: summary.slice(0, 300),
    description: data.description?.trim().slice(0, 4000),
    location: data.location?.trim().slice(0, 300),
    allDay: !!data.allDay,
    start: data.start,
    end: data.end,
  });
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
