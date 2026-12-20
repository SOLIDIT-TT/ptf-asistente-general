'use client';

import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

// Mismos colores que --paper en globals.css: la barra del navegador / del
// sistema acompaña al tema elegido a mano, no solo al del sistema.
const THEME_COLOR = { light: '#f6f1e7', dark: '#171513' };

function applyThemeColor(isDark: boolean) {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.setAttribute('content', isDark ? THEME_COLOR.dark : THEME_COLOR.light);
  });
}

/** Fila de menú para alternar claro / oscuro. */
export default function ThemeToggle() {
  const [isDark, setIsDark] = useState<boolean | null>(null);

  useEffect(() => {
    // Leemos la clase que ya puso theme-init-script antes de pintar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggle = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    applyThemeColor(next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex w-full items-center gap-3 px-4 py-3 text-left text-[15px] font-medium transition-colors hover:bg-accent-soft"
    >
      {isDark ? <Sun size={18} className="text-warm" /> : <Moon size={18} className="text-accent" />}
      {isDark ? 'Tema claro' : 'Tema oscuro'}
    </button>
  );
}
