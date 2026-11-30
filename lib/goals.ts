import { query } from './db';

export type Goals = { calories: number; protein: number; carbs: number; fat: number; water: number };

export const DEFAULT_GOALS: Goals = { calories: 2000, protein: 100, carbs: 250, fat: 65, water: 2000 };

const LIMITS: Record<keyof Goals, [number, number, string]> = {
  calories: [500, 10000, 'Calories goal must be 500–10000'],
  protein: [0, 1000, 'Protein goal must be 0–1000 g'],
  carbs: [0, 1000, 'Carbs goal must be 0–1000 g'],
  fat: [0, 1000, 'Fat goal must be 0–1000 g'],
  water: [0, 10000, 'Water goal must be 0–10000 ml'],
};

export async function getGoals(userId: number): Promise<Goals> {
  const [g] = await query<Goals>('select calories, protein, carbs, fat, water from goals where user_id = $1', [userId]);
  return g ?? DEFAULT_GOALS;
}

export async function saveGoals(userId: number, g: Goals): Promise<void> {
  await query(
    `insert into goals (user_id, calories, protein, carbs, fat, water) values ($1, $2, $3, $4, $5, $6)
     on conflict (user_id) do update set calories = $2, protein = $3, carbs = $4, fat = $5, water = $6`,
    [userId, g.calories, g.protein, g.carbs, g.fat, g.water],
  );
}

export function parseGoals(raw: Record<string, unknown>): Goals | string {
  const out = {} as Goals;
  for (const [k, [min, max, msg]] of Object.entries(LIMITS) as [keyof Goals, [number, number, string]][]) {
    const s = String(raw[k] ?? '').trim();
    const n = Number(s);
    if (s === '' || !Number.isFinite(n) || n < min || n > max) return msg;
    out[k] = Math.round(n);
  }
  return out;
}
