import ActionForm from './ActionForm';
import { addWaterAction, undoWaterAction } from '@/app/(app)/water-actions';

const STEP = 250;

export default function WaterTracker({ date, total, goal }: { date: string; total: number; goal: number }) {
  const drops = Math.max(1, Math.min(16, Math.ceil(goal / STEP)));
  const filled = Math.floor(total / STEP);
  const quick = (ml: number) => (
    <ActionForm action={addWaterAction} className="inline" submit={`+${ml}`} quiet>
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="ml" value={ml} />
    </ActionForm>
  );
  return (
    <section className="panel" aria-labelledby="water-h">
      <div className="section-head">
        <h2 id="water-h">Water</h2>
        <span className="kcal">{total} / {goal} ml</span>
      </div>
      <div className="drops" role="img" aria-label={`${total} of ${goal} ml of water`}>
        {Array.from({ length: drops }, (_, i) => (
          <span key={i} className={i < filled ? 'drop on' : 'drop'} />
        ))}
      </div>
      <div className="row wrap">
        {quick(250)}
        {quick(500)}
        <ActionForm action={addWaterAction} className="row" submit="Add" quiet>
          <input type="hidden" name="date" value={date} />
          <input name="ml" type="number" inputMode="numeric" min={1} max={5000} placeholder="ml" aria-label="Custom amount in ml" className="small-input" required />
        </ActionForm>
        {total > 0 && (
          <ActionForm action={undoWaterAction} className="inline" submit="Undo" quiet>
            <input type="hidden" name="date" value={date} />
          </ActionForm>
        )}
      </div>
    </section>
  );
}
