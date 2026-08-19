'use client';

import { useEffect, useState } from 'react';
import { getCurrentWeather, describeWeatherCode, type CurrentWeather } from '@/lib/services/weather.service';

type Status = 'idle' | 'locating' | 'loading' | 'ready' | 'denied' | 'insecure' | 'error';

export default function WeatherWidget() {
  const [status, setStatus] = useState<Status>('idle');
  const [weather, setWeather] = useState<CurrentWeather | null>(null);

  const fetchWeather = () => {
    // La Geolocation API requiere contexto seguro (HTTPS o localhost).
    // Por HTTP en una IP de red, el navegador bloquea el pedido sin mostrar
    // ningún cartel de permiso — por eso "Reintentar" parecía no hacer nada.
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setStatus('insecure');
      return;
    }

    if (!('geolocation' in navigator)) {
      setStatus('error');
      return;
    }

    setStatus('locating');

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        setStatus('loading');
        try {
          const data = await getCurrentWeather(coords.latitude, coords.longitude);
          setWeather(data);
          setStatus('ready');
        } catch {
          setStatus('error');
        }
      },
      (err) => {
        setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'error');
      },
      { timeout: 10_000 }
    );
  };

  useEffect(() => {
    fetchWeather();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status === 'idle' || status === 'locating' || status === 'loading') {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-black/10 p-4 text-sm text-foreground/50">
        Buscando el clima…
      </div>
    );
  }

  if (status === 'insecure') {
    return (
      <div className="rounded-2xl border border-black/10 p-4">
        <p className="text-sm text-foreground/60">
          El clima necesita HTTPS (o <code className="text-xs">localhost</code>) para pedir tu ubicación.
          Por IP de red plana el navegador la bloquea de entrada.
        </p>
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <div className="flex flex-col gap-2 rounded-2xl border border-black/10 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-foreground/60">Ubicación bloqueada para este sitio</p>
          <button onClick={fetchWeather} className="text-sm font-medium underline">
            Reintentar
          </button>
        </div>
        <p className="text-xs text-foreground/40">
          Una vez bloqueado, el botón no puede reabrir el permiso solo: tocá el candadito 🔒 junto a la URL →
          Permisos del sitio → Ubicación → Permitir, y después reintentá.
        </p>
      </div>
    );
  }

  if (status === 'error' || !weather) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 p-4">
        <p className="text-sm text-foreground/60">No se pudo obtener el clima</p>
        <button onClick={fetchWeather} className="text-sm font-medium underline">
          Reintentar
        </button>
      </div>
    );
  }

  const { label, emoji } = describeWeatherCode(weather.weatherCode);

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-black/10 p-4">
      <span className="text-4xl">{emoji}</span>
      <div className="flex flex-1 flex-col">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold tabular-nums">{weather.temperature}°</span>
          <span className="text-sm text-foreground/60">{label}</span>
        </div>
        <p className="text-xs text-foreground/50">
          Sensación {weather.apparentTemperature}° · Humedad {weather.humidity}% · Viento {weather.windSpeed} km/h
        </p>
      </div>
    </div>
  );
}