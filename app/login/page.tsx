'use client';

import { Suspense, useEffect, useState } from 'react';
import { signIn, getProviders } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { User, Lock, Loader2 } from 'lucide-react';

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/';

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

    window.location.href = callbackUrl;
  };

  return (
    <div className="flex w-full max-w-sm flex-col items-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-sm border-b-4 border-cyan-500 bg-sky-600 shadow-lg shadow-sky-900/20">
        <img src="/favicon.ico" alt="SOLID IT" className="h-9 w-9" />
      </div>

      <h1 className="text-2xl font-bold tracking-wide text-slate-900 transition-colors dark:text-white">
        SOLID IT
      </h1>
      <p className="mb-10 mt-1 font-mono text-sm uppercase text-slate-500 transition-colors dark:text-slate-400">
        Sistema de Gestión Móvil
      </p>

      <form
        onSubmit={handleCredentialsSubmit}
        className="w-full space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-xl transition-colors dark:border-slate-700 dark:bg-slate-800"
      >
        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-slate-500 transition-colors dark:text-slate-400">
            Email
          </label>
          <div className="relative">
            <User className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" size={18} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-900 transition-all focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs uppercase text-slate-500 transition-colors dark:text-slate-400">
            Contraseña
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" size={18} />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-900 transition-all focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-4 flex w-full items-center justify-center rounded border-b-2 border-sky-800 bg-sky-600 py-3 text-sm font-medium uppercase tracking-wider text-white transition-colors hover:bg-sky-500 active:translate-y-[2px] active:border-b-0 disabled:opacity-80"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 animate-spin" size={18} /> Validando…
            </>
          ) : (
            'Autenticar'
          )}
        </button>

        {googleEnabled && (
          <>
            <div className="flex items-center gap-3 pt-1 text-xs text-slate-400 dark:text-slate-500">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              O
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>
            <button
              type="button"
              onClick={() => signIn('google', { callbackUrl })}
              className="w-full rounded border border-slate-200 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Continuar con Google
            </button>
          </>
        )}
      </form>

      <div className="mt-6 flex items-center justify-center gap-2 font-mono text-xs text-slate-500 transition-colors dark:text-slate-400">
        <span className="h-2 w-2 rounded-full bg-emerald-500" /> Conexión Segura (TLS)
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex h-full w-full flex-1 flex-col items-center justify-center bg-slate-50 px-6 font-sans text-slate-800 transition-colors duration-300 dark:bg-slate-900">
      <Suspense fallback={<Loader2 className="animate-spin text-slate-400" size={32} />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}