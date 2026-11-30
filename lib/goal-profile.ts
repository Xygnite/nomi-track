// Safe for the browser: no database imports.
export const ACTIVITY = {
  sitting: 'Mostly sitting',
  light: 'Light: walks or 1 to 3 workouts a week',
  active: 'Active: 3 to 5 workouts a week',
  very: 'Very active: hard training most days or a physical job',
} as const;
export const AIMS = { lose: 'Lose weight', keep: 'Keep my weight', gain: 'Gain weight' } as const;

export type GoalAnswers = { sex: 'female' | 'male'; age: number; activity: keyof typeof ACTIVITY; aim: keyof typeof AIMS };
export type GoalProfile = GoalAnswers & { kg: number; heightCm: number };

/** Checks the answers a person gives before asking for goals; returns an error message when one is off. */
export function parseGoalAnswers(raw: Record<string, unknown>): GoalAnswers | string {
  const age = Number(raw.age);
  if (!Number.isInteger(age) || age < 18 || age > 100) return 'Age must be a whole number from 18 to 100';
  if (raw.sex !== 'female' && raw.sex !== 'male') return 'Pick female or male';
  if (typeof raw.activity !== 'string' || !Object.hasOwn(ACTIVITY, raw.activity)) return 'Pick how active you are';
  if (typeof raw.aim !== 'string' || !Object.hasOwn(AIMS, raw.aim)) return 'Pick your aim';
  return { sex: raw.sex, age, activity: raw.activity as GoalAnswers['activity'], aim: raw.aim as GoalAnswers['aim'] };
}
