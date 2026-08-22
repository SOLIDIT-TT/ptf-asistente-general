'use client';

import { useEffect, useState } from 'react';
import { Inbox } from 'lucide-react';
import {
  listConnectedAccountsForGmailAction,
  listRecentEmailsAction,
} from '@/app/actions/gmail';

interface ConnectedAccount {
  id: string;
  label: string;
  googleEmail: string;
}

interface EmailSummary {
  id: string;
  subject: string;
  from: string;
  snippet: string;
  isUnread: boolean;
}

const CARD =
  'flex flex-col h-full rounded-none border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-[4px_4px_0px_rgba(148,163,184,0.3)] dark:shadow-[4px_4px_0px_rgba(15,23,42,1)]';

export default function GmailWidget() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [emails, setEmails] = useState<EmailSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEmails = async (accountId: string) => {
    try {
      const data = await listRecentEmailsAction(accountId, 5);
      setEmails(data);
    } catch {
      setError('No se pudo cargar el mail');
    }
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const accs = await listConnectedAccountsForGmailAction();
      setAccounts(accs);
      if (accs.length > 0) {
        const firstId = accs[0].id;
        setSelectedAccountId(firstId);
        await loadEmails(firstId);
      }
    } catch {
      setError('No se pudo cargar el mail');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAccountChange = async (accountId: string) => {
    setSelectedAccountId(accountId);
    setLoading(true);
    await loadEmails(accountId);
    setLoading(false);
  };

  const currentLabel = accounts.find((a) => a.id === selectedAccountId)?.label ?? '';
  const unreadCount = emails.filter((e) => e.isUnread).length;

  return (
    <div className={CARD}>
      <header className="flex items-center justify-between border-b-2 border-slate-300 bg-slate-100 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
        <h3 className="flex items-center gap-2 truncate font-mono text-[11px] font-bold uppercase tracking-widest text-slate-600 dark:text-cyan-400">
          <Inbox size={14} /> SYS.INBOX {currentLabel && `// ${currentLabel.toUpperCase()}`}
        </h3>
        {emails.length > 0 && (
          <span className="shrink-0 bg-red-500 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
            {unreadCount > 0 ? `${unreadCount} Unread` : `${emails.length} mails`}
          </span>
        )}
      </header>

      <div className="flex flex-1 flex-col">
        {loading ? (
          <p className="p-3 font-mono text-xs text-slate-500">Cargando…</p>
        ) : error ? (
          <div className="flex items-center justify-between p-3">
            <p className="font-mono text-xs text-red-500">{error}</p>
            <button onClick={load} className="font-mono text-xs font-bold underline">
              Reintentar
            </button>
          </div>
        ) : accounts.length === 0 ? (
          <div className="flex items-center justify-between p-3">
            <p className="font-mono text-xs text-slate-500">Sin cuentas conectadas</p>
            <a href="/api/integrations/google/connect" className="font-mono text-xs font-bold underline">
              Conectar
            </a>
          </div>
        ) : (
          <>
            {accounts.length > 1 && (
              <div className="flex flex-wrap gap-2 border-b border-dashed border-slate-200 p-2 dark:border-slate-700">
                {accounts.map((acc) => (
                  <button
                    key={acc.id}
                    onClick={() => handleAccountChange(acc.id)}
                    className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      selectedAccountId === acc.id
                        ? 'bg-slate-800 text-white dark:bg-cyan-600'
                        : 'border border-slate-200 text-slate-500 dark:border-slate-700'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            )}

            {emails.length === 0 ? (
              <p className="p-3 font-mono text-xs text-slate-500">No hay mails recientes</p>
            ) : (
              emails.map((email) => (
                <div
                  key={email.id}
                  className={`flex flex-col gap-1 border-b border-dashed border-slate-200 p-3 last:border-0 dark:border-slate-700 ${
                    email.isUnread ? 'bg-red-50 dark:bg-red-950/10' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`truncate font-mono text-xs font-bold ${
                        email.isUnread ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {email.from}
                    </span>
                  </div>
                  <span
                    className={`truncate text-[11px] ${
                      email.isUnread ? 'font-medium text-slate-700 dark:text-slate-300' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {email.subject}
                  </span>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}