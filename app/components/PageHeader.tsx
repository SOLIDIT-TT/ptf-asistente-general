import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import ThemeButton from './ThemeButton';

/**
 * Encabezado de las pantallas internas: botón de volver + título.
 * Todas las pantallas del "marco" de la app lo usan, así se ven iguales.
 */
export default function PageHeader({
  title,
  backHref = '/',
  backLabel = 'Volver al inicio',
  maxWidth = 'max-w-2xl',
  children,
}: {
  title: string;
  backHref?: string;
  backLabel?: string;
  /** Ancho máximo, para alinear con el contenido de la pantalla */
  maxWidth?: string;
  /** Acciones opcionales a la derecha */
  children?: React.ReactNode;
}) {
  return (
    <header className="flex-shrink-0 px-5 pb-3 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className={`mx-auto flex w-full items-center gap-3 ${maxWidth}`}>
        <Link
          href={backHref}
          aria-label={backLabel}
          className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink text-ink transition-colors hover:bg-surface"
        >
          <ChevronLeft size={22} />
        </Link>
        <h1 className="flex-1 font-display text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
        <ThemeButton />
      </div>
    </header>
  );
}
