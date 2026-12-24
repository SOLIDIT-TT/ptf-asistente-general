'use client';

import { Suspense, useEffect, useState } from 'react';
import { signIn, getProviders } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import ThemeButton from '@/app/components/ThemeButton';

/**
 * callbackUrl viene de la URL, así que cualquiera puede armar un link con lo
 * que quiera adentro. Solo aceptamos rutas internas: si no, un
 * "javascript:..." se ejecutaría al loguearte, o un "https://otro-sitio"
 * te mandaría afuera con cara de que fue la app.
 * Auth.js a veces la manda absoluta (https://tu-dominio/notas), por eso
 * también aceptamos URLs del mismo origen y nos quedamos con el path.
 */
function safeCallbackUrl(raw: string | null): string {
  if (!raw) return '/';
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return '/';
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/';
  }
}

function LoginForm() {
  const searchParams = useSearchParams();
  const rawCallbackUrl = searchParams.get('callbackUrl');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    getProviders().then((providers) => {
      setGoogleEnabled(!!providers?.google);
    });
  }, []);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError('Email o contraseña incorrectos');
      return;
    }

    window.location.href = safeCallbackUrl(rawCallbackUrl);
  };

  const field =
    'h-12 w-full border-0 border-b-[1.5px] border-ink bg-transparent px-0.5 text-lg text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-b-[2.5px] focus:border-accent';

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">SOLID IT</span>
        <h1 className="font-display text-[44px] font-semibold leading-[1.02] tracking-tight">
          Tu cuaderno
          <br />
          de todos los días.
        </h1>
        <p className="text-base text-muted">Agenda, anotadores y notas en un solo lugar.</p>
      </div>

      <form onSubmit={handleCredentialsSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-sm font-semibold">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="vos@mail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={field}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="password" className="text-sm font-semibold">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={field}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 flex h-[54px] items-center justify-center gap-2 rounded-[4px] border-[1.5px] border-ink bg-accent font-display text-[19px] font-semibold text-on-accent shadow-[3px_3px_0_var(--shadow)] transition-all hover:bg-accent-strong active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-70"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={18} /> Entrando…
            </>
          ) : (
            'Entrar'
          )}
        </button>

        {googleEnabled && (
          <button
            type="button"
            onClick={() => signIn('google', { callbackUrl: safeCallbackUrl(rawCallbackUrl) })}
            className="h-[50px] rounded-[4px] border-[1.5px] border-ink bg-surface text-[15px] font-semibold transition-colors hover:bg-accent-soft"
          >
            Continuar con Google
          </button>
        )}
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="relative flex h-full w-full flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-8">
      <div className="absolute right-5 top-[max(1.25rem,env(safe-area-inset-top))]">
        <ThemeButton />
      </div>
      <Suspense fallback={<Loader2 className="animate-spin text-muted" size={32} />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}