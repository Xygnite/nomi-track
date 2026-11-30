import Link from 'next/link';
import { notFound } from 'next/navigation';
import FoodForm from '@/components/FoodForm';
import { requireUser } from '@/lib/session';
import { getFood } from '@/lib/food';
import { deleteFoodAction } from '../../food-actions';

export default async function EditFoodPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const id = Number((await params).id);
  const entry = Number.isInteger(id) ? await getFood(me.id, id) : null;
  if (!entry) notFound();
  return (
    <div className="narrow">
      <div className="screen-head"><h1>Edit food</h1></div>
      <section className="panel">
        <FoodForm initial={entry} id={entry.id} />
      </section>
      <form action={deleteFoodAction} className="danger-row">
        <input type="hidden" name="id" value={entry.id} />
        <input type="hidden" name="date" value={entry.date} />
        <span className="muted">Remove this entry?</span>
        <button type="submit" className="btn btn-danger">Delete</button>
      </form>
      <Link href={`/?date=${entry.date}`} className="back">Back to the day</Link>
    </div>
  );
}
