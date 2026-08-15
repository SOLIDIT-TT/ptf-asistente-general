'use client';

import { useEffect, useState } from 'react';
import { signIn, getProviders } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';

export default function LoginPage() {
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
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 p-4 pt-16">
      <header className="text-center">
        <h1 className="text-2xl font-bold">Iniciar sesión</h1>
      </header>

      <form onSubmit={handleCredentialsSubmit} className="flex flex-col gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          required
          className="rounded-lg border border-black/20 bg-transparent px-3 py-2"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Contraseña"
          required
          className="rounded-lg border border-black/20 bg-transparent px-3 py-2"
        />

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-foreground py-2 font-medium text-background disabled:opacity-40"
        >
          {loading ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>

      {googleEnabled && (
        <>
          <div className="flex items-center gap-3 text-xs text-foreground/40">
            <div className="h-px flex-1 bg-black/10" />
            O
            <div className="h-px flex-1 bg-black/10" />
          </div>

          <button
            onClick={() => signIn('google', { callbackUrl })}
            className="rounded-lg border border-black/20 py-2 font-medium"
          >
            Continuar con Google
          </button>
        </>
      )}
    </div>
  );
}