'use server';

import { requireUserId } from '@/lib/requireAuth';
import * as gymService from '@/lib/services/gym.service';

export async function getGymOverviewAction() {
  const userId = await requireUserId();
  return gymService.getOverview(userId);
}

export async function startGymTodayAction() {
  const userId = await requireUserId();
  return gymService.startToday(userId);
}

export async function addGymSetAction(sessionId: string, data: { exercise: string; weightKg: number; reps: number }) {
  const userId = await requireUserId();
  return gymService.addSet(userId, sessionId, data);
}

export async function deleteGymSetAction(setId: string) {
  const userId = await requireUserId();
  return gymService.deleteSet(userId, setId);
}

export async function deleteGymSessionAction(sessionId: string) {
  const userId = await requireUserId();
  return gymService.deleteSession(userId, sessionId);
}
