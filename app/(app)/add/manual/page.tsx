import Link from 'next/link';
import FoodForm from '@/components/FoodForm';
import { pageDate } from '@/lib/page-helpers';

export default async function ManualAddPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { date, meal } = await pageDate(searchParams);
  return (
    <div className="narrow">
      <div className="screen-head"><h1>Type it in</h1></div>
      <section className="panel">
        <FoodForm initial={{ date, meal, name: '', calories: 0, protein: 0, carbs: 0, fat: 0, source: 'manual' }} />
      </section>
      <Link href={`/?date=${date}`} className="back">Back to the day</Link>
    </div>
  );
}
