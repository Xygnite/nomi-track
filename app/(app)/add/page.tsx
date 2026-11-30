import Link from 'next/link';
import { pageDate } from '@/lib/page-helpers';

export default async function AddMenuPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { date, meal } = await pageDate(searchParams);
  const q = `?date=${date}&meal=${meal}`;
  return (
    <div className="narrow">
      <div className="screen-head"><h1>Add food</h1></div>
      <div className="choices">
        <Link className="choice" href={`/add/photo${q}`}>Snap a photo<small>The AI guesses, you check it</small></Link>
        <Link className="choice" href={`/add/describe${q}`}>Describe it<small>Type what you ate, the AI works out the rest</small></Link>
        <Link className="choice" href={`/add/barcode${q}`}>Scan a barcode<small>Exact label numbers</small></Link>
        <Link className="choice" href={`/add/manual${q}`}>Type it in<small>Name and calories</small></Link>
      </div>
      <Link href={`/?date=${date}`} className="back">Back to the day</Link>
    </div>
  );
}
