import Link from 'next/link';
import { pageDate } from '@/lib/page-helpers';
import BarcodeLogger from './BarcodeLogger';

export default async function BarcodePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { date, meal } = await pageDate(searchParams);
  return (
    <div className="narrow">
      <div className="screen-head"><h1>Scan a barcode</h1></div>
      <section className="panel">
        <BarcodeLogger date={date} meal={meal} />
      </section>
      <Link href={`/?date=${date}`} className="back">Back to the day</Link>
    </div>
  );
}
