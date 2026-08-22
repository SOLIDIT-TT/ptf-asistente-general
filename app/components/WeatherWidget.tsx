'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getCurrentWeather, describeWeatherCode, type CurrentWeather } from '@/lib/services/weather.service';

type Status = 'idle' | 'locating' | 'loading' | 'ready' | 'denied' | 'insecure' | 'error';

const CARD =
  'rounded-none border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-[4px_4px_0px_rgba(148,163,184,0.3)] dark:shadow-[4px_4px_0px_rgba(15,23,42,1)]';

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
      <div className={`flex items-center justify-center p-6 font-mono text-sm uppercase tracking-widest text-slate-500 ${CARD}`}>
        <Loader2 className="mr-3 animate-spin text-cyan-500" size={18} /> Obteniendo Telemetría...
      </div>
    );
  }

  if (status === 'insecure') {
    return (
      <div className={`p-4 ${CARD}`}>
        <p className="font-mono text-xs text-slate-600 dark:text-slate-400">
          ERR_INSECURE_CTX: el clima necesita HTTPS (o{' '}
          <code className="font-bold text-cyan-600 dark:text-cyan-400">localhost</code>) para pedir tu ubicación.
        </p>
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <div className={`flex flex-col gap-2 p-4 ${CARD}`}>
        <div className="flex items-center justify-between gap-3 border-b border-dashed border-slate-200 pb-2 dark:border-slate-700">
          <p className="font-mono text-xs font-bold uppercase text-red-500">Ubicación Bloqueada</p>
          <button onClick={fetchWeather} className="font-mono text-xs font-bold text-slate-800 hover:underline dark:text-cyan-400">
            Reintentar
          </button>
        </div>
        <p className="font-mono text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
          INFO: tocá el candadito 🔒 junto a la URL → Permisos del sitio → Ubicación → Permitir, y después reintentá.
        </p>
      </div>
    );
  }

  if (status === 'error' || !weather) {
    return (
      <div className={`flex items-center justify-between gap-3 p-4 ${CARD}`}>
        <p className="font-mono text-xs font-bold uppercase text-red-500">Fallo en Telemetría</p>
        <button onClick={fetchWeather} className="font-mono text-xs font-bold text-slate-800 hover:underline dark:text-cyan-400">
          Reintentar
        </button>
      </div>
    );
  }

  const { label, emoji } = describeWeatherCode(weather.weatherCode);

  return (
    <div className={`relative flex items-center gap-4 overflow-hidden p-4 ${CARD}`}>
      <div className="absolute right-0 top-0 border-b-2 border-l-2 border-slate-300 bg-slate-100 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
        Sys.Weather
      </div>
      <span className="z-10 ml-2 text-4xl">{emoji}</span>
      <div className="z-10 flex flex-1 flex-col pt-2">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-3xl font-bold tracking-tighter tabular-nums text-slate-900 dark:text-cyan-400">
            {weather.temperature}°
          </span>
          <span className="truncate font-mono text-xs font-bold uppercase text-slate-600 dark:text-slate-300">{label}</span>
        </div>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Sens {weather.apparentTemperature}° · Hum {weather.humidity}% · Vnt {weather.windSpeed} km/h
        </p>
      </div>
    </div>
  );
}