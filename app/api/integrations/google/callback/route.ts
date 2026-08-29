import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { requireUserId } from '@/lib/requireAuth';
import prisma from '@/lib/prisma';
import { exchangeCodeForTokens, getGoogleUserInfo } from '@/lib/services/googleOAuth.service';

// Igual que en connect/route.ts: no confiamos en req.url para armar el
// redirect final. Detrás del túnel de Cloudflare, Next.js ve la conexión
// interna (http://0.0.0.0:3000), no la URL pública real — usamos
// APP_BASE_URL, que sí es fija y correcta.
function appUrl(path: string) {
  const base = process.env.APP_BASE_URL ?? 'http://localhost:3000';
  return new URL(path, base);
}

export async function GET(req: NextRequest) {
  const userId = await requireUserId();

  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const cookieStore = await cookies();
  const expectedState = cookieStore.get('google_connect_state')?.value;
  cookieStore.delete('google_connect_state');

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(appUrl('/?googleConnect=error'));
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    if (!tokens.refresh_token) {
      // Pasa si el usuario ya había dado consentimiento antes y Google no
      // reemitió el refresh_token (no debería pasar con prompt=consent, pero
      // por las dudas avisamos en vez de guardar una conexión rota).
      return NextResponse.redirect(appUrl('/?googleConnect=no-refresh-token'));
    }

    const profile = await getGoogleUserInfo(tokens.access_token);

    await prisma.connectedGoogleAccount.upsert({
      where: { userId_googleEmail: { userId, googleEmail: profile.email } },
      create: {
        userId,
        googleEmail: profile.email,
        label: profile.email,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: Math.floor(Date.now() / 1000) + tokens.expires_in,
        scope: tokens.scope,
      },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: Math.floor(Date.now() / 1000) + tokens.expires_in,
        scope: tokens.scope,
      },
    });

    return NextResponse.redirect(appUrl('/?googleConnect=success'));
  } catch {
    return NextResponse.redirect(appUrl('/?googleConnect=error'));
  }
}