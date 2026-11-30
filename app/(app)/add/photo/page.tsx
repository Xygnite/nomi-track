import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { pageDate } from '@/lib/page-helpers';
import PhotoLogger from './PhotoLogger';

export default async function PhotoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const { date, meal, sp } = await pageDate(searchParams);
  const mode = sp.mode === 'label' ? 'label' : 'meal';
  return (
    <div className="narrow">
      <div className="screen-head"><h1>{mode === 'label' ? 'Photo of the label' : 'Snap your meal'}</h1></div>
      <section className="panel">
        <PhotoLogger date={date} meal={meal} mode={mode} isAdmin={me.role === 'admin'} />
      </section>
      <Link href={`/?date=${date}`} className="back">Back to the day</Link>
    </div>
  );
}
