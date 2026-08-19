import prisma from '@/lib/prisma';
import { refreshGoogleAccessToken } from './googleOAuth.service';

const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1';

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

export interface EmailSummary {
  id: string;
  subject: string;
  from: string;
  snippet: string;
  isUnread: boolean;
}

function getHeader(headers: { name: string; value: string }[], name: string) {
  return headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? '';
}

export async function listRecentEmails(
  userId: string,
  connectedAccountId: string,
  maxResults = 10
): Promise<EmailSummary[]> {
  const accessToken = await getValidAccessToken(userId, connectedAccountId);

  const listRes = await fetch(
    `${GMAIL_API}/users/me/messages?maxResults=${maxResults}&labelIds=INBOX`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) throw new Error('GMAIL_LIST_FAILED');
  const listData = await listRes.json();

  const messages = await Promise.all(
    (listData.messages ?? []).map(async (m: { id: string }) => {
      const res = await fetch(
        `${GMAIL_API}/users/me/messages/${m.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const data = await res.json();
      return {
        id: data.id,
        subject: getHeader(data.payload.headers, 'Subject') || '(Sin asunto)',
        from: getHeader(data.payload.headers, 'From'),
        snippet: data.snippet,
        isUnread: (data.labelIds ?? []).includes('UNREAD'),
      };
    })
  );

  return messages;
}

export async function sendEmail(
  userId: string,
  connectedAccountId: string,
  data: { to: string; subject: string; body: string }
) {
  const accessToken = await getValidAccessToken(userId, connectedAccountId);

  const rawMessage = [
    `To: ${data.to}`,
    `Subject: ${data.subject}`,
    'Content-Type: text/plain; charset=utf-8',
    '',
    data.body,
  ].join('\n');

  // Gmail espera el mensaje raw en base64url (no el base64 estándar)
  const encoded = Buffer.from(rawMessage)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await fetch(`${GMAIL_API}/users/me/messages/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: encoded }),
  });
  if (!res.ok) throw new Error('GMAIL_SEND_FAILED');
  return res.json();
}
