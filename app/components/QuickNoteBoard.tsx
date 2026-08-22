'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Copy, Save, RefreshCw, Trash2, Check } from 'lucide-react';
import {
  getQuickNoteAction,
  saveQuickNoteAction,
  clearQuickNoteAction,
} from '@/app/actions/quickNote';

const CARD =
  'rounded-none border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-[4px_4px_0px_rgba(148,163,184,0.3)] dark:shadow-[4px_4px_0px_rgba(15,23,42,1)]';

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

  return (
    <div className="flex h-full w-full flex-col bg-slate-50 font-sans transition-colors duration-300 dark:bg-slate-900">
      <header className="z-10 flex flex-shrink-0 items-center gap-3 border-b-2 border-slate-300 bg-white px-5 pb-4 pt-10 transition-colors dark:border-slate-700 dark:bg-slate-800">
        <Link href="/" className="rounded-none border border-slate-300 bg-slate-100 p-2 text-slate-700 transition-colors hover:bg-slate-200 dark:border-cyan-900 dark:bg-slate-700 dark:text-cyan-400 dark:hover:bg-slate-600">
          <ChevronLeft size={20} />
        </Link>
        <h2 className="font-mono text-sm font-bold uppercase tracking-widest text-slate-800 dark:text-cyan-400">
          Nota Rápida
        </h2>
      </header>

      <main className="flex-1 overflow-y-auto p-4">
        <div className={`flex flex-col gap-3 p-4 ${CARD}`}>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400">
              {loading
                ? 'Cargando…'
                : updatedAt
                ? `Última edición: ${updatedAt.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}`
                : 'Sin guardar todavía'}
            </span>
            <button
              onClick={load}
              className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-cyan-400"
            >
              <RefreshCw size={12} /> Actualizar
            </button>
          </div>

          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Escribí o pegá acá tu texto…"
            rows={10}
            className="w-full resize-none border-2 border-slate-300 bg-slate-50 p-3 text-base text-slate-900 outline-none transition-colors focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleSave}
              disabled={saveStatus === 'saving'}
              className="flex flex-1 items-center justify-center gap-2 bg-slate-800 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-slate-700 disabled:opacity-50 dark:bg-cyan-600 dark:hover:bg-cyan-500"
            >
              <Save size={14} />
              {saveStatus === 'saving' ? 'Guardando…' : saveStatus === 'saved' ? '¡Guardado!' : 'Guardar'}
            </button>

            <button
              onClick={handleCopy}
              disabled={!content}
              className="flex flex-1 items-center justify-center gap-2 border-2 border-slate-300 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copiado' : 'Copiar'}
            </button>

            <button
              onClick={handleClear}
              disabled={!content}
              className="flex items-center justify-center gap-2 border-2 border-slate-300 px-3 py-2.5 text-red-500 transition-colors hover:bg-red-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-red-950/20"
              aria-label="Vaciar nota"
            >
              <Trash2 size={14} />
            </button>
          </div>

          <p className="font-mono text-[10px] leading-relaxed text-slate-400 dark:text-slate-500">
            Se guarda una sola nota por cuenta — al guardar acá, se pisa el contenido anterior. Abrí esta
            pantalla en otro dispositivo logueado y tocá &quot;Actualizar&quot; para verla.
          </p>
        </div>
      </main>
    </div>
  );
}
