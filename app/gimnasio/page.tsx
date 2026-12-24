import PageHeader from '@/app/components/PageHeader';
import GymView from '@/app/components/gym/GymView';

export const metadata = { title: 'Gimnasio · SOLID IT' };

export default function GimnasioPage() {
  return (
    <div className="flex h-full w-full flex-col">
      <PageHeader title="Gimnasio" />
      <main className="flex-1 overflow-y-auto px-5 pb-10 pt-2">
        <div className="mx-auto w-full max-w-2xl">
          <GymView />
        </div>
      </main>
    </div>
  );
}
