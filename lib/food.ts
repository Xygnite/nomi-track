import { query } from './db';
import { isIsoDate } from './dates';

export const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type Meal = (typeof MEALS)[number];
const SOURCES = ['manual', 'photo', 'barcode'] as const;

export type FoodInput = {
  date: string;
  meal: Meal;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: (typeof SOURCES)[number];
};
export type FoodEntry = FoodInput & { id: number };

const COLUMNS = 'id, date::text as date, meal, name, calories, protein, carbs, fat, source';
const round1 = (n: number) => Math.round(n * 10) / 10;

function number(v: unknown, min: number, max: number, fallback?: number): number | null {
  const s = String(v ?? '').trim();
  if (s === '') return fallback ?? null;
  const n = Number(s);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

/** Returns the cleaned input, or an error message for the user. */
export function parseFoodInput(raw: Record<string, unknown>): FoodInput | string {
  const name = String(raw.name ?? '').trim();
  if (!name || name.length > 100) return 'Give the food a name (up to 100 characters)';
  const calories = number(raw.calories, 0, 10000);
  if (calories === null) return 'Calories must be between 0 and 10000';
  const [protein, carbs, fat] = [raw.protein, raw.carbs, raw.fat].map((v) => number(v, 0, 1000, 0));
  if (protein === null || carbs === null || fat === null) return 'Protein, carbs and fat must be between 0 and 1000 g';
  if (!isIsoDate(raw.date)) return 'Pick a valid date';
  if (!MEALS.includes(raw.meal as Meal)) return 'Pick a meal';
  const source = raw.source ?? 'manual';
  if (!SOURCES.includes(source as FoodInput['source'])) return 'Unknown source';
  return {
    date: raw.date, meal: raw.meal as Meal, name, calories: Math.round(calories),
    protein: round1(protein), carbs: round1(carbs), fat: round1(fat), source: source as FoodInput['source'],
  };
}

const values = (f: FoodInput) => [f.date, f.meal, f.name, f.calories, f.protein, f.carbs, f.fat, f.source];

export async function addFood(userId: number, input: FoodInput): Promise<number> {
  const [row] = await query<{ id: number }>(
    `insert into food_entries (user_id, date, meal, name, calories, protein, carbs, fat, source)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
    [userId, ...values(input)],
  );
  return row.id;
}

export async function addFoods(userId: number, inputs: FoodInput[]): Promise<void> {
  for (const input of inputs) await addFood(userId, input);
}

export async function getFood(userId: number, id: number): Promise<FoodEntry | null> {
  const [row] = await query<FoodEntry>(`select ${COLUMNS} from food_entries where id = $1 and user_id = $2`, [id, userId]);
  return row ?? null;
}

export async function updateFood(userId: number, id: number, input: FoodInput): Promise<boolean> {
  const rows = await query(
    `update food_entries set date = $3, meal = $4, name = $5, calories = $6, protein = $7, carbs = $8, fat = $9, source = $10
     where id = $1 and user_id = $2 returning id`,
    [id, userId, ...values(input)],
  );
  return rows.length > 0;
}

export async function deleteFood(userId: number, id: number): Promise<boolean> {
  const rows = await query('delete from food_entries where id = $1 and user_id = $2 returning id', [id, userId]);
  return rows.length > 0;
}

export async function listFood(userId: number, date: string): Promise<FoodEntry[]> {
  return query<FoodEntry>(`select ${COLUMNS} from food_entries where user_id = $1 and date = $2 order by id`, [userId, date]);
}

export function totals(entries: FoodEntry[]): { calories: number; protein: number; carbs: number; fat: number } {
  const t = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const e of entries) {
    t.calories += e.calories;
    t.protein += e.protein;
    t.carbs += e.carbs;
    t.fat += e.fat;
  }
  return { calories: t.calories, protein: round1(t.protein), carbs: round1(t.carbs), fat: round1(t.fat) };
}
