import { MEALS, type Meal } from '@/lib/food';

export const MEAL_LABELS: Record<Meal, string> = {
  breakfast: '🍳 Breakfast',
  lunch: '🍱 Lunch',
  dinner: '🍲 Dinner',
  snack: '🍪 Snack',
};

export function mealForHour(hour: number): Meal {
  if (hour < 11) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour >= 17 && hour < 22) return 'dinner';
  return 'snack';
}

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
