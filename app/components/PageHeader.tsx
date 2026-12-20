import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

/**
 * Encabezado de las pantallas internas: botón de volver + título.
 * Todas las pantallas del "marco" de la app lo usan, así se ven iguales.
 */
export default function PageHeader({
  title,
  backHref = '/',
  backLabel = 'Volver al inicio',
  children,
}: {
  title: string;
  backHref?: string;
  backLabel?: string;
  /** Acciones opcionales a la derecha */
  children?: React.ReactNode;
}) {
  return (
    <header className="flex-shrink-0 px-5 pb-3 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="mx-auto flex w-full max-w-2xl items-center gap-3">
        <Link
          href={backHref}
          aria-label={backLabel}
          className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink text-ink transition-colors hover:bg-surface"
        >
          <ChevronLeft size={22} />
        </Link>
        <h1 className="flex-1 font-display text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </header>
  );
}
