'use client';

import { useEffect, useRef, useState } from 'react';
import { Copy, Save, RefreshCw, Trash2, Check } from 'lucide-react';
import PageHeader from './PageHeader';
import {
  getQuickNoteAction,
  saveQuickNoteAction,
  clearQuickNoteAction,
} from '@/app/actions/quickNote';

type SaveStatus = 'idle' | 'saving' | 'saved';

export default function QuickNoteBoard() {
  const [content, setContent] = useState('');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const load = async () => {
    setLoading(true);
    const note = await getQuickNoteAction();
    setContent(note?.content ?? '');
    setUpdatedAt(note?.updatedAt ?? null);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    setSaveStatus('saving');
    const note = await saveQuickNoteAction(content);
    setUpdatedAt(note.updatedAt);
    setSaveStatus('saved');
    setTimeout(() => setSaveStatus('idle'), 1500);
  };

  const handleClear = async () => {
    if (content && !confirm('¿Vaciar la nota?')) return;
    await clearQuickNoteAction();
    setContent('');
    setUpdatedAt(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      // Fallback para contexto inseguro (HTTP por IP de red) donde
      // navigator.clipboard no existe: selecciona el texto y usa el
      // comando de copiado clásico, que no depende de HTTPS.
      textareaRef.current?.select();
      document.execCommand('copy');
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const updatedLabel = loading
    ? 'Cargando…'
    : updatedAt
    ? `Guardada ${updatedAt.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}`
    : 'Todavía sin guardar';

  return (
    <div className="flex h-full w-full flex-col">
      <PageHeader title="Portapapeles" />

      <main className="flex-1 overflow-y-auto px-5 pb-8 pt-2">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <div className="card flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted">{updatedLabel}</span>
              <button
                onClick={load}
                className="flex min-h-11 items-center gap-1.5 px-1 text-sm font-semibold text-accent hover:underline"
              >
                <RefreshCw size={14} /> Actualizar
              </button>
            </div>

            <label htmlFor="quick-note" className="sr-only">
              Nota
            </label>
            <textarea
              id="quick-note"
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escribí o pegá acá tu texto…"
              rows={10}
              className="w-full resize-none rounded-[4px] border border-line bg-paper p-3 text-base leading-relaxed text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-accent"
            />

            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={saveStatus === 'saving'}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[4px] border-[1.5px] border-ink bg-accent font-semibold text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-60"
              >
                {saveStatus === 'saved' ? <Check size={16} /> : <Save size={16} />}
                {saveStatus === 'saving' ? 'Guardando…' : saveStatus === 'saved' ? 'Guardado' : 'Guardar'}
              </button>

              <button
                onClick={handleCopy}
                disabled={!content}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[4px] border-[1.5px] border-ink bg-surface font-semibold transition-colors hover:bg-accent-soft disabled:opacity-40"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>

              <button
                onClick={handleClear}
                disabled={!content}
                aria-label="Vaciar nota"
                className="flex h-12 w-12 items-center justify-center rounded-[4px] border-[1.5px] border-ink bg-surface text-red-700 transition-colors hover:bg-red-50 disabled:opacity-40 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          <p className="px-1 text-sm leading-relaxed text-muted">
            Hay una sola nota por cuenta: al guardar se reemplaza la anterior. Abrí esta pantalla en otro dispositivo y
            tocá &quot;Actualizar&quot; para verla.
          </p>
        </div>
      </main>
    </div>
  );
}
