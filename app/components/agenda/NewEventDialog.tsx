'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { createEventAction } from '@/app/actions/calendar';
import { accountColor } from '@/lib/agendaColors';
import { addDays } from '@/lib/agendaDates';

export interface DialogAccount {
  id: string;
  label: string;
  googleEmail?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromDateInput = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Hora sugerida: la próxima hora en punto si es hoy, 09:00 si es otro día. */
function suggestedTimes(day: Date) {
  const now = new Date();
  const isToday = toDateInput(day) === toDateInput(now);
  const startHour = isToday ? Math.min(now.getHours() + 1, 22) : 9;
  return { start: `${pad(startHour)}:00`, end: `${pad(startHour + 1)}:00` };
}

/** Suma una hora a "HH:MM" sin pasar de 23:59 (para acompañar al inicio). */
function plusOneHour(time: string) {
  const [h, m] = time.split(':').map(Number);
  return h >= 23 ? '23:59' : `${pad(h + 1)}:${pad(m)}`;
}

/**
 * Formulario para crear un evento en una de las cuentas de Google conectadas.
 *
 * Se monta cerrado y se abre con `open`. Al crear con éxito llama a
 * `onCreated` (para recargar la vista) y se cierra.
 */
export default function NewEventDialog({
  open,
  onClose,
  onCreated,
  accounts,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  accounts: DialogAccount[];
  defaultDate: Date;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  const [summary, setSummary] = useState('');
  const [accountId, setAccountId] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [date, setDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que se abre (y solo entonces) arranca limpio con el día que se
  // estaba mirando. Si la pantalla de atrás se redibuja con el modal abierto,
  // no se pierde lo que ya escribiste.
  const wasOpen = useRef(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const justOpened = open && !wasOpen.current;
    wasOpen.current = open;
    if (justOpened) {
      const times = suggestedTimes(defaultDate);
      setSummary('');
      setAccountId((prev) => (accounts.some((a) => a.id === prev) ? prev : accounts[0]?.id ?? ''));
      setAllDay(false);
      setDate(toDateInput(defaultDate));
      setEndDate(toDateInput(defaultDate));
      setStartTime(times.start);
      setEndTime(times.end);
      setLocation('');
      setDescription('');
      setError(null);
      setSaving(false);
      if (!dialog.open) dialog.showModal();
      requestAnimationFrame(() => titleRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, defaultDate, accounts]);

  const changeStartTime = (value: string) => {
    // Si el fin quedaba antes del nuevo inicio, lo corremos para mantener 1 h
    if (!endTime || endTime <= value) setEndTime(plusOneHour(value));
    setStartTime(value);
  };

  const changeDate = (value: string) => {
    if (!endDate || endDate < value) setEndDate(value);
    setDate(value);
  };

  const validate = (): string | null => {
    if (!summary.trim()) return 'Poné un título.';
    if (!accountId) return 'Elegí en qué cuenta va el evento.';
    if (!date) return 'Elegí la fecha.';
    if (allDay) {
      if (!endDate || endDate < date) return 'La fecha de fin no puede ser anterior al inicio.';
    } else {
      if (!startTime || !endTime) return 'Completá la hora de inicio y de fin.';
      if (endTime <= startTime) return 'La hora de fin tiene que ser después del inicio.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await createEventAction(accountId, {
        summary,
        location,
        description,
        allDay,
        ...(allDay
          ? // Google pide el fin de los eventos de día completo como el día siguiente al último
            { start: date, end: toDateInput(addDays(fromDateInput(endDate), 1)) }
          : // La hora la arma el navegador en tu zona horaria y la manda con zona (ISO)
            { start: new Date(`${date}T${startTime}`).toISOString(), end: new Date(`${date}T${endTime}`).toISOString() }),
      });
      onCreated();
      onClose();
    } catch {
      setError('No se pudo crear el evento. Revisá la conexión con la cuenta y probá de nuevo.');
      setSaving(false);
    }
  };

  const id = (name: string) => `${uid}-${name}`;
  const label = 'text-sm font-semibold';
  const input =
    // color-scheme: así los íconos de calendario y reloj del navegador se ven bien en oscuro
    'h-12 w-full min-w-0 rounded-[4px] border border-line bg-paper px-3 text-base text-ink outline-none transition-colors [color-scheme:light] placeholder:text-muted/70 focus:border-accent dark:[color-scheme:dark]';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={id('title')}
      // Escape o tocar el fondo: cerramos por nuestro lado para que el estado quede en sintonía
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && !saving && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-md bg-transparent p-0 text-ink backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
    >
      <form onSubmit={handleSubmit} noValidate className="card flex max-h-[calc(100dvh-2rem)] flex-col p-0">
        <header className="flex items-center gap-3 border-b-[1.5px] border-ink px-5 py-3">
          <h2 id={id('title')} className="flex-1 font-display text-xl font-semibold">
            Nuevo evento
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent-soft"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
          {/* Título */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={id('summary')} className={label}>
              Título
            </label>
            <input
              id={id('summary')}
              ref={titleRef}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Ej.: Turno con el dentista"
              maxLength={300}
              required
              className={input}
            />
          </div>

          {/* Cuenta */}
          <fieldset className="flex flex-col gap-1.5">
            <legend className={`${label} mb-1.5`}>Cuenta</legend>
            {accounts.length === 1 ? (
              <p className="flex items-center gap-2 text-[15px]">
                <span className={`h-2.5 w-2.5 rounded-full ${accountColor(0).dot}`} />
                {accounts[0].label}
                {accounts[0].googleEmail && <span className="truncate text-sm text-muted">· {accounts[0].googleEmail}</span>}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {accounts.map((acc, i) => {
                  const checked = acc.id === accountId;
                  return (
                    <label
                      key={acc.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] px-3.5 text-[15px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
                        checked ? `${accountColor(i).ring} bg-accent-soft font-semibold` : 'border-line hover:border-ink'
                      }`}
                    >
                      <input
                        type="radio"
                        name={id('account')}
                        value={acc.id}
                        checked={checked}
                        onChange={() => setAccountId(acc.id)}
                        className="sr-only"
                      />
                      <span className={`h-2.5 w-2.5 rounded-full ${accountColor(i).dot}`} />
                      {acc.label}
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          {/* Todo el día */}
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
            <span className={label}>Todo el día</span>
            <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="peer sr-only" />
            <span
              aria-hidden="true"
              className="relative h-7 w-12 rounded-full border-[1.5px] border-ink bg-paper transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-ink after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-5 peer-checked:after:bg-on-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
            />
          </label>

          {/* Cuándo */}
          {allDay ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={id('date')} className={label}>
                  Desde
                </label>
                <input id={id('date')} type="date" value={date} onChange={(e) => changeDate(e.target.value)} className={input} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={id('endDate')} className={label}>
                  Hasta
                </label>
                <input
                  id={id('endDate')}
                  type="date"
                  value={endDate}
                  min={date}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={input}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={id('date')} className={label}>
                  Fecha
                </label>
                <input id={id('date')} type="date" value={date} onChange={(e) => changeDate(e.target.value)} className={input} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={id('start')} className={label}>
                    Empieza
                  </label>
                  <input
                    id={id('start')}
                    type="time"
                    value={startTime}
                    onChange={(e) => changeStartTime(e.target.value)}
                    className={input}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={id('end')} className={label}>
                    Termina
                  </label>
                  <input id={id('end')} type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={input} />
                </div>
              </div>
            </>
          )}

          {/* Ubicación */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={id('location')} className={label}>
              Lugar <span className="font-normal text-muted">(opcional)</span>
            </label>
            <input
              id={id('location')}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Dirección o link de la reunión"
              maxLength={300}
              className={input}
            />
          </div>

          {/* Descripción */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={id('description')} className={label}>
              Notas <span className="font-normal text-muted">(opcional)</span>
            </label>
            <textarea
              id={id('description')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={4000}
              className={`${input} h-auto resize-none py-2.5 leading-relaxed`}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
              {error}
            </p>
          )}
        </div>

        <footer className="flex gap-2 border-t border-line px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-12 flex-1 rounded-[4px] border-[1.5px] border-ink bg-surface font-semibold transition-colors hover:bg-accent-soft"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex h-12 flex-[1.4] items-center justify-center gap-2 rounded-[4px] border-[1.5px] border-ink bg-accent font-display text-lg font-semibold text-on-accent shadow-[3px_3px_0_var(--shadow)] transition-all hover:bg-accent-strong active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-70"
          >
            {saving ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Creando…
              </>
            ) : (
              'Crear evento'
            )}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
