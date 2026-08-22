'use server';

import { requireUserId } from '@/lib/requireAuth';
import * as quickNoteService from '@/lib/services/quickNote.service';

export async function getQuickNoteAction() {
  const userId = await requireUserId();
  return quickNoteService.getQuickNote(userId);
}

export async function saveQuickNoteAction(content: string) {
  const userId = await requireUserId();
  return quickNoteService.saveQuickNote(userId, content);
}

export async function clearQuickNoteAction() {
  const userId = await requireUserId();
  return quickNoteService.clearQuickNote(userId);
}
