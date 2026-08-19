import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'crypto';
import { requireUserId } from '@/lib/requireAuth';
import { buildGoogleAuthUrl } from '@/lib/services/googleOAuth.service';

export async function GET() {
  await requireUserId(); // solo usuarios logueados pueden conectar cuentas

  const state = randomBytes(16).toString('hex');
  const cookieStore = await cookies();
  cookieStore.set('google_connect_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 10, // 10 minutos, tiempo de sobra para completar el flujo
    path: '/',
  });

  return NextResponse.redirect(buildGoogleAuthUrl(state));
}
