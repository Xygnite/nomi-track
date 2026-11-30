import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { pageDate } from '@/lib/page-helpers';
import DescribeLogger from './DescribeLogger';

export default async function DescribePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const { date, meal } = await pageDate(searchParams);
  return (
    <div className="narrow">
      <div className="screen-head"><h1>Describe it</h1></div>
      <section className="panel">
        <DescribeLogger date={date} meal={meal} isAdmin={me.role === 'admin'} />
      </section>
      <Link href={`/?date=${date}`} className="back">Back to the day</Link>
    </div>
  );
}
