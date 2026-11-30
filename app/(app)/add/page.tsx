import Link from 'next/link';
import { pageDate } from '@/lib/page-helpers';

export default async function AddMenuPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { date, meal } = await pageDate(searchParams);
  const q = `?date=${date}&meal=${meal}`;
  return (
    <>
      <h1>Add food</h1>
      <div className="stack">
        <Link className="card big-choice" href={`/add/photo${q}`}>📸 <span>Snap a photo<small>The AI guesses, you check it</small></span></Link>
        <Link className="card big-choice" href={`/add/barcode${q}`}>🏷️ <span>Scan a barcode<small>Exact label numbers</small></span></Link>
        <Link className="card big-choice" href={`/add/manual${q}`}>✏️ <span>Type it in<small>Name and calories</small></span></Link>
      </div>
      <Link href={`/?date=${date}`} className="add-link">‹ Back to the day</Link>
    </>
  );
}
