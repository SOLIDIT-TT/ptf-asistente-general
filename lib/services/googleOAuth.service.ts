const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo';

// Calendar (lectura y escritura) + Gmail (leer y enviar, no borrar/administrar la cuenta)
export const GOOGLE_INTEGRATION_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
].join(' ');

export function getConnectRedirectUri() {
  // AUTH_URL_BASE = la URL pública de tu app (ej: http://localhost:3000,
  // o https://tudominio.com en producción). La agregamos aparte para no
  // depender de AUTH_URL/trustHost, que es cosa de Auth.js.
  const base = process.env.APP_BASE_URL ?? 'http://localhost:3000';
  return `${base}/api/integrations/google/callback`;
}

export function buildGoogleAuthUrl(state: string) {
  const params = new URLSearchParams({
    client_id: process.env.AUTH_GOOGLE_ID!,
    redirect_uri: getConnectRedirectUri(),
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    scope: GOOGLE_INTEGRATION_SCOPES,
    state,
  });
  return `${AUTH_URL}?${params}`;
}

export async function exchangeCodeForTokens(code: string) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.AUTH_GOOGLE_ID!,
      client_secret: process.env.AUTH_GOOGLE_SECRET!,
      grant_type: 'authorization_code',
      code,
      redirect_uri: getConnectRedirectUri(),
    }),
  });

  if (!res.ok) throw new Error('GOOGLE_TOKEN_EXCHANGE_FAILED');
  return res.json() as Promise<{
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    scope: string;
  }>;
}

export async function refreshGoogleAccessToken(refreshToken: string) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.AUTH_GOOGLE_ID!,
      client_secret: process.env.AUTH_GOOGLE_SECRET!,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) throw new Error('GOOGLE_REFRESH_FAILED');
  return res.json() as Promise<{ access_token: string; expires_in: number; refresh_token?: string }>;
}

export async function getGoogleUserInfo(accessToken: string) {
  const res = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('GOOGLE_USERINFO_FAILED');
  return res.json() as Promise<{ email: string; name?: string; picture?: string }>;
}
