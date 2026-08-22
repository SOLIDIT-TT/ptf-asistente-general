'use server';

import { requireUserId } from '@/lib/requireAuth';
import * as gmailService from '@/lib/services/gmail.service';
import { listConnectedAccounts } from '@/lib/services/googlecalendar.service';

export async function listConnectedAccountsForGmailAction() {
  const userId = await requireUserId();
  return listConnectedAccounts(userId);
}

export async function listRecentEmailsAction(connectedAccountId: string, maxResults?: number) {
  const userId = await requireUserId();
  return gmailService.listRecentEmails(userId, connectedAccountId, maxResults);
}

export async function sendEmailAction(
  connectedAccountId: string,
  data: { to: string; subject: string; body: string }
) {
  const userId = await requireUserId();
  return gmailService.sendEmail(userId, connectedAccountId, data);
}