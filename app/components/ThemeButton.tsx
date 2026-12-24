'use client';

import { useEffect, useRef, useState } from 'react';
import { Moon, Sun, X } from 'lucide-react';
import PullCord from '@/components/kokonutui/pull-cord';
import { isDarkTheme, setDarkTheme, THEME_EVENT } from '@/lib/theme';

// Cuánto hay que mantener apretado el botón para que aparezca la lámpara
const LONG_PRESS_MS = 600;

/**
 * Botón redondo para pasar de claro a oscuro con un toque.
 *
 * Easter egg: si lo mantenés apretado, aparece una tarjeta con una lámpara de
 * cordón (Pull Cord, de Kokonut UI). Tirar del cordón cambia el tema:
 * lámpara prendida = claro, apagada = oscuro.
 */
export default function ThemeButton() {
  const [dark, setDark] = useState<boolean | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Si el toque largo abrió la lámpara, el "click" que llega al soltar no
  // tiene que cambiar el tema.
  const longPressed = useRef(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(isDarkTheme());
    const onChange = (e: Event) => setDark((e as CustomEvent<{ dark: boolean }>).detail.dark);
    window.addEventListener(THEME_EVENT, onChange);
    return () => window.removeEventListener(THEME_EVENT, onChange);
  }, []);

  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };

  const startPress = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    longPressed.current = false;
    cancelPress();
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      navigator.vibrate?.(15);
      dialogRef.current?.showModal();
    }, LONG_PRESS_MS);
  };

  const handleClick = () => {
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    setDarkTheme(!isDarkTheme());
  };

  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        onPointerDown={startPress}
        onPointerUp={cancelPress}
        onPointerLeave={cancelPress}
        onPointerCancel={cancelPress}
        // En el celu, mantener apretado abre el menú contextual del navegador
        onContextMenu={(e) => e.preventDefault()}
        aria-label={dark ? 'Pasar a tema claro' : 'Pasar a tema oscuro'}
        title="Tocá para cambiar el tema · mantené apretado para una sorpresa"
        className="flex h-11 w-11 touch-manipulation select-none items-center justify-center rounded-full border-[1.5px] border-ink text-ink transition-colors hover:bg-surface [-webkit-touch-callout:none]"
      >
        {dark === null ? null : dark ? <Sun size={20} className="text-warm" /> : <Moon size={20} />}
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Lámpara para cambiar el tema"
        // Tocar fuera de la tarjeta (sobre el fondo oscurecido) la cierra
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto bg-transparent p-0 text-ink backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
      >
        <div className="card flex flex-col items-center gap-4 p-5">
          <div className="flex w-full items-start justify-between gap-4">
            <div>
              <p className="font-display text-xl font-semibold">Encontraste la lámpara</p>
              <p className="text-sm text-muted">Tirá del cordón para prender o apagar la luz.</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar"
              className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full hover:bg-accent-soft"
            >
              <X size={20} />
            </button>
          </div>
          {dark !== null && (
            <PullCord
              checked={!dark}
              onCheckedChange={(on) => setDarkTheme(!on)}
              label={dark ? 'Tema oscuro' : 'Tema claro'}
            />
          )}
        </div>
      </dialog>
    </>
  );
}
