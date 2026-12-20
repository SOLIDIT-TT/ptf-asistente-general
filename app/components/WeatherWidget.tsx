'use client';

import { useEffect, useState } from 'react';
import { CloudSun, Loader2, MapPin } from 'lucide-react';
import { getCurrentWeather, describeWeatherCode, type CurrentWeather } from '@/lib/services/weather.service';

type Status = 'idle' | 'locating' | 'loading' | 'ready' | 'denied' | 'insecure' | 'error';

/** Clima en una sola línea. Si no hay ubicación, ofrece activarla sin mostrar un error rojo. */
export default function WeatherWidget() {
  const [status, setStatus] = useState<Status>('idle');
  const [weather, setWeather] = useState<CurrentWeather | null>(null);

  const fetchWeather = () => {
    // La Geolocation API requiere contexto seguro (HTTPS o localhost).
    // Por HTTP en una IP de red, el navegador bloquea el pedido sin mostrar
    // ningún cartel de permiso.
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
          setWeather(await getCurrentWeather(coords.latitude, coords.longitude));
          setStatus('ready');
        } catch {
          setStatus('error');
        }
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'error'),
      { timeout: 10_000 }
    );
  };

  useEffect(() => {
    fetchWeather();
  }, []);

  const line = 'flex min-h-6 items-center gap-2 text-[15px] text-muted';

  if (status === 'idle' || status === 'locating' || status === 'loading') {
    return (
      <p className={line}>
        <Loader2 size={18} className="animate-spin text-warm" /> Buscando el clima…
      </p>
    );
  }

  if (status === 'insecure') {
    return (
      <p className={line}>
        <MapPin size={18} className="text-warm" /> El clima necesita HTTPS para usar tu ubicación.
      </p>
    );
  }

  if (status === 'denied') {
    return (
      <p className={line}>
        <MapPin size={18} className="text-warm" />
        <span>
          Sin permiso de ubicación.{' '}
          <button onClick={fetchWeather} className="font-semibold text-accent underline underline-offset-2">
            Reintentar
          </button>
        </span>
      </p>
    );
  }

  if (status === 'error' || !weather) {
    return (
      <p className={line}>
        <CloudSun size={18} className="text-warm" />
        <span>
          No se pudo traer el clima.{' '}
          <button onClick={fetchWeather} className="font-semibold text-accent underline underline-offset-2">
            Reintentar
          </button>
        </span>
      </p>
    );
  }

  const { label } = describeWeatherCode(weather.weatherCode);

  return (
    <p className={line}>
      <CloudSun size={20} className="flex-shrink-0 text-warm" />
      <span>
        <strong className="font-semibold text-ink">{weather.temperature}°</strong>, {label.toLowerCase()}. Sensación{' '}
        {weather.apparentTemperature}°.
      </span>
    </p>
  );
}
