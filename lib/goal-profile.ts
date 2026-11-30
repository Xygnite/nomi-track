// Safe for the browser: no database imports.
import type { Goals } from './goals';
export const ACTIVITY = {
  sitting: 'Mostly sitting',
  light: 'Light: walks or 1 to 3 workouts a week',
  active: 'Active: 3 to 5 workouts a week',
  very: 'Very active: hard training most days or a physical job',
} as const;
export const AIMS = { lose: 'Lose weight', keep: 'Keep my weight', gain: 'Gain weight' } as const;

export type GoalAnswers = { sex: 'female' | 'male'; age: number; activity: keyof typeof ACTIVITY; aim: keyof typeof AIMS };
export type GoalProfile = GoalAnswers & { kg: number; heightCm: number };
/** What the setup and Settings forms hold: the answers, height and weight, as typed. */
export type ProfileDraft = Record<'heightCm' | 'kg' | 'age' | 'sex' | 'activity' | 'aim', string>;

/** Checks the answers a person gives before asking for goals; returns an error message when one is off. */
export function parseGoalAnswers(raw: Record<string, unknown>): GoalAnswers | string {
  const age = Number(raw.age);
  if (!Number.isInteger(age) || age < 18 || age > 100) return 'Age must be a whole number from 18 to 100';
  if (raw.sex !== 'female' && raw.sex !== 'male') return 'Pick female or male';
  if (typeof raw.activity !== 'string' || !Object.hasOwn(ACTIVITY, raw.activity)) return 'Pick how active you are';
  if (typeof raw.aim !== 'string' || !Object.hasOwn(AIMS, raw.aim)) return 'Pick your aim';
  return { sex: raw.sex, age, activity: raw.activity as GoalAnswers['activity'], aim: raw.aim as GoalAnswers['aim'] };
}

/** The answers plus height and weight, as typed into the setup or Settings form. */
export function parseGoalProfile(raw: Record<string, unknown>): GoalProfile | string {
  const answers = parseGoalAnswers(raw);
  if (typeof answers === 'string') return answers;
  const num = (v: unknown) => (v === '' || v == null ? NaN : Number(String(v).replace(',', '.')));
  const heightCm = num(raw.heightCm);
  const kg = num(raw.kg);
  if (!Number.isFinite(heightCm) || heightCm < 100 || heightCm > 250) return 'Enter a height between 100 and 250 cm';
  if (!Number.isFinite(kg) || kg < 20 || kg > 400) return 'Enter a weight between 20 and 400 kg';
  return { ...answers, heightCm, kg };
}

const FACTOR = { sitting: 1.2, light: 1.375, active: 1.55, very: 1.725 } as const;
const CHANGE = { lose: -500, keep: 0, gain: 300 } as const;

/** Daily goals from Mifflin-St Jeor times an activity factor, no AI needed. */
export function calculateGoals(p: GoalProfile): Goals {
  const rest = 10 * p.kg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const calories = Math.max(1200, Math.round((rest * FACTOR[p.activity] + CHANGE[p.aim]) / 10) * 10);
  // Protein from the weight at a BMI of 25 at most, so it stays sensible for larger bodies.
  const refKg = Math.min(p.kg, 25 * (p.heightCm / 100) ** 2);
  const protein = Math.round(refKg * (p.aim === 'keep' ? 1.2 : 1.6));
  const fat = Math.round((calories * 0.3) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  const water = Math.min(4000, Math.round((p.kg * 35) / 50) * 50);
  return { calories, protein, carbs, fat, water };
}

/** Asks the server's AI for goals (browser side). Returns the goals and a reason, or a message to show. */
export async function askAiForGoals(p: GoalProfile): Promise<{ goals: Goals; reason: string } | { error: string }> {
  try {
    const res = await fetch('/api/suggest-goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 409) return { error: "AI isn't set up yet. Ask an admin to add a key." };
    if (!res.ok) return { error: json.error ?? 'Something went wrong. Try again.' };
    return { goals: json.goals, reason: json.reason ?? '' };
  } catch {
    return { error: 'No connection. Try again.' };
  }
}
