import PageHeader from '@/app/components/PageHeader';
import AgendaView from '@/app/components/agenda/AgendaView';

export const metadata = { title: 'Agenda · SOLID IT' };

export default function AgendaPage() {
  return (
    <div className="flex h-full w-full flex-col">
      <PageHeader title="Agenda" maxWidth="max-w-5xl" />
      <main className="flex-1 overflow-y-auto px-5 pb-10 pt-2">
        {/* Más ancha que las otras pantallas: en escritorio la semana va en 7 columnas */}
        <div className="mx-auto w-full max-w-5xl">
          <AgendaView />
        </div>
      </main>
    </div>
  );
}
