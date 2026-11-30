import Link from 'next/link';
import { pageDate } from '@/lib/page-helpers';
import BarcodeLogger from './BarcodeLogger';

export default async function BarcodePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { date, meal } = await pageDate(searchParams);
  return (
    <>
      <h1>🏷️ Scan a barcode</h1>
      <section className="card">
        <BarcodeLogger date={date} meal={meal} />
      </section>
      <Link href={`/?date=${date}`} className="add-link">‹ Back to the day</Link>
    </>
  );
}
