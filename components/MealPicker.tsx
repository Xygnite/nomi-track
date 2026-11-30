import { MEALS, MEAL_LABELS, type Meal } from '@/lib/meals';

export default function MealPicker({ value }: { value: Meal }) {
  return (
    <fieldset className="chips">
      <legend>Meal</legend>
      {MEALS.map((m) => (
        <label key={m} className="chip">
          <input type="radio" name="meal" value={m} defaultChecked={m === value} />
          <span>{MEAL_LABELS[m]}</span>
        </label>
      ))}
    </fieldset>
  );
}
