import prisma from '@/lib/prisma';
import { refreshGoogleAccessToken } from './googleOAuth.service';

const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1';

// Solo envío. La lectura de la bandeja se sacó (mostraba más que nada spam);
// si vuelve, hay que sumar de nuevo el scope gmail.readonly en
// googleOAuth.service.ts y reconectar las cuentas.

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

/**
 * Un salto de línea dentro de un header termina ese header y empieza otro:
 * con "hola\r\nBcc: x@y.com" en el asunto se podría agregar destinatarios
 * ocultos. Los headers van siempre en una sola línea.
 */
function singleLine(value: string) {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Los headers de un mail solo admiten ASCII. Si el asunto tiene tildes, ñ o
 * emojis, hay que codificarlo (RFC 2047) o llega como "Reuni??n".
 */
function encodeHeader(value: string) {
  const clean = singleLine(value);
  if (/^[\x20-\x7E]*$/.test(clean)) return clean;
  // Cada "encoded-word" puede tener como mucho 75 caracteres: partimos el
  // texto en trozos (sin cortar caracteres al medio) y los unimos con un
  // salto + espacio, que es como se continúa un header en otra línea.
  const chars = Array.from(clean);
  const words: string[] = [];
  for (let i = 0; i < chars.length; i += 10) {
    const chunk = chars.slice(i, i + 10).join('');
    words.push(`=?UTF-8?B?${Buffer.from(chunk, 'utf-8').toString('base64')}?=`);
  }
  return words.join('\r\n ');
}

export async function sendEmail(
  userId: string,
  connectedAccountId: string,
  data: { to: string; subject: string; body: string }
) {
  const accessToken = await getValidAccessToken(userId, connectedAccountId);

  // El estándar pide CRLF como separador de líneas, también en el cuerpo.
  // El cuerpo va en base64 para que las tildes no dependan de que cada
  // servidor intermedio respete el 8-bit.
  const body = data.body.replace(/\r?\n/g, '\r\n');
  const rawMessage = [
    `To: ${singleLine(data.to)}`,
    `Subject: ${encodeHeader(data.subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(body, 'utf-8').toString('base64').replace(/.{76}/g, '$&\r\n'),
  ].join('\r\n');

  // Gmail espera el mensaje raw en base64url (no el base64 estándar)
  const encoded = Buffer.from(rawMessage, 'utf-8').toString('base64url');

  const res = await fetch(`${GMAIL_API}/users/me/messages/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: encoded }),
  });
  if (!res.ok) throw new Error('GMAIL_SEND_FAILED');
  return res.json();
}
