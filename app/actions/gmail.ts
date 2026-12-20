'use server';

import { requireUserId } from '@/lib/requireAuth';
import * as gmailService from '@/lib/services/gmail.service';

export async function sendEmailAction(
  connectedAccountId: string,
  data: { to: string; subject: string; body: string }
) {
  const userId = await requireUserId();
  return gmailService.sendEmail(userId, connectedAccountId, data);
}
