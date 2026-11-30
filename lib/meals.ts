// Safe for the browser: no database imports.
export const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type Meal = (typeof MEALS)[number];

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
