'use client';

import { useEffect, useState } from 'react';

export default function LiveClock() {
  const [dateTime, setDateTime] = useState({ date: 'Cargando…', time: '' });

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setDateTime({
        date: now.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' }),
        time: now.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
      });
    };
    update();
    const interval = setInterval(update, 60_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <p className="font-mono text-xs text-slate-500 transition-colors dark:text-slate-400">
      {dateTime.date} | {dateTime.time}
    </p>
  );
}
