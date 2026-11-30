import ActionForm from './ActionForm';
import MealPicker from './MealPicker';
import { saveFoodAction } from '@/app/(app)/food-actions';
import type { FoodEntry, FoodInput } from '@/lib/food';

export default function FoodForm({ initial, id }: { initial: FoodInput; id?: FoodEntry['id'] }) {
  return (
    <ActionForm action={saveFoodAction} submit={id ? 'Save changes' : 'Add food'}>
      {id && <input type="hidden" name="id" value={id} />}
      <input type="hidden" name="date" value={initial.date} />
      <input type="hidden" name="source" value={initial.source} />
      <MealPicker value={initial.meal} />
      <label className="field">
        Food
        <input name="name" defaultValue={initial.name} maxLength={100} required placeholder="e.g. Banana" />
      </label>
      <label className="field">
        Calories (kcal)
        <input name="calories" type="number" inputMode="numeric" min={0} max={10000} step="any" defaultValue={initial.name ? initial.calories : ''} required />
      </label>
      <div className="grid3">
        <label className="field">
          Protein g
          <input name="protein" type="number" inputMode="decimal" min={0} max={1000} step="any" defaultValue={initial.protein || ''} />
        </label>
        <label className="field">
          Carbs g
          <input name="carbs" type="number" inputMode="decimal" min={0} max={1000} step="any" defaultValue={initial.carbs || ''} />
        </label>
        <label className="field">
          Fat g
          <input name="fat" type="number" inputMode="decimal" min={0} max={1000} step="any" defaultValue={initial.fat || ''} />
        </label>
      </div>
    </ActionForm>
  );
}
