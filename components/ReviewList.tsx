'use client';

import { useActionState, useState } from 'react';
import MealPicker from './MealPicker';
import { saveFoodsAction } from '@/app/(app)/food-actions';
import type { FoodGuess } from '@/lib/ai';
import type { Meal } from '@/lib/food';

/** Editable list of AI guesses. Nothing is saved until the user presses Save. */
export default function ReviewList({
  guesses, date, meal, source,
}: { guesses: FoodGuess[]; date: string; meal: Meal; source: 'photo' | 'barcode' }) {
  const [rows, setRows] = useState(() => guesses.map((g, i) => ({ ...g, key: i })));
  const [state, action, pending] = useActionState(saveFoodsAction, {});
  return (
    <form action={action} className="stack">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="source" value={source} />
      <p className="muted">Check the guesses and fix anything that looks off.</p>
      {rows.map((r, i) => (
        <div key={r.key} className="review-row">
          <div className="row bottom">
            <label className="field grow">
              Food {r.portion && <span className="muted small">({r.portion})</span>}
              <input name={`items.${i}.name`} defaultValue={r.name} maxLength={100} required />
            </label>
            <button type="button" className="btn btn-small btn-icon btn-quiet" aria-label={`Remove ${r.name}`}
              onClick={() => setRows(rows.filter((x) => x.key !== r.key))}>✕</button>
          </div>
          <div className="grid4">
            <label className="field">kcal<input name={`items.${i}.calories`} type="number" min={0} max={10000} step="any" defaultValue={r.calories} required /></label>
            <label className="field">P g<input name={`items.${i}.protein`} type="number" min={0} max={1000} step="any" defaultValue={r.protein} /></label>
            <label className="field">C g<input name={`items.${i}.carbs`} type="number" min={0} max={1000} step="any" defaultValue={r.carbs} /></label>
            <label className="field">F g<input name={`items.${i}.fat`} type="number" min={0} max={1000} step="any" defaultValue={r.fat} /></label>
          </div>
        </div>
      ))}
      {rows.length > 0 && <MealPicker value={meal} />}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button type="submit" className="btn btn-primary" disabled={pending || rows.length === 0}>
        {pending ? 'Saving…' : `Save ${rows.length} item${rows.length === 1 ? '' : 's'}`}
      </button>
    </form>
  );
}
