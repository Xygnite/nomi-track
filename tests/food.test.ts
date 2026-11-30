import { test, expect, beforeEach } from 'vitest';
import { freshDb } from './helpers/db';
import { createUser } from '@/lib/users';
import { addFood, addFoods, getFood, updateFood, deleteFood, listFood, totals, parseFoodInput, type FoodInput } from '@/lib/food';
import { getGoals, saveGoals, parseGoals, DEFAULT_GOALS } from '@/lib/goals';

let a: number;
let b: number;
const D = '2026-11-30';
const entry = (over: Partial<FoodInput> = {}): FoodInput => ({
  date: D, meal: 'lunch', name: 'Rice', calories: 206, protein: 4.3, carbs: 45, fat: 0.4, source: 'manual', ...over,
});

beforeEach(async () => {
  await freshDb();
  a = (await createUser('amy', 'amy password', 'user')).id;
  b = (await createUser('ben', 'ben password', 'user')).id;
});

test('add, list and total a day', async () => {
  await addFood(a, entry());
  await addFoods(a, [entry({ name: 'Egg', calories: 78, protein: 6.3, carbs: 0.6, fat: 5.3, meal: 'breakfast', source: 'photo' })]);
  await addFood(a, entry({ date: '2026-11-29', calories: 999 }));
  const list = await listFood(a, D);
  expect(list.map((e) => e.name).sort()).toEqual(['Egg', 'Rice']);
  expect(list[0].date).toBe(D);
  expect(totals(list)).toEqual({ calories: 284, protein: 10.6, carbs: 45.6, fat: 5.7 });
  expect(totals([])).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 });
});

test('parseFoodInput validates and defaults', () => {
  const ok = { date: D, meal: 'snack', name: '  Apple ', calories: '95', source: 'manual' };
  expect(parseFoodInput(ok)).toEqual({ date: D, meal: 'snack', name: 'Apple', calories: 95, protein: 0, carbs: 0, fat: 0, source: 'manual' });
  expect(parseFoodInput({ ...ok, name: '  ' })).toBeTypeOf('string');
  expect(parseFoodInput({ ...ok, calories: '-1' })).toBeTypeOf('string');
  expect(parseFoodInput({ ...ok, calories: '10001' })).toBeTypeOf('string');
  expect(parseFoodInput({ ...ok, calories: 'abc' })).toBeTypeOf('string');
  expect(parseFoodInput({ ...ok, calories: '' })).toBeTypeOf('string');
  expect(parseFoodInput({ ...ok, date: '2026-13-01' })).toBeTypeOf('string');
  expect(parseFoodInput({ ...ok, meal: 'brunch' })).toBeTypeOf('string');
  expect(parseFoodInput({ ...ok, protein: '1001' })).toBeTypeOf('string');
  expect(parseFoodInput({ ...ok, source: 'hack' })).toBeTypeOf('string');
});

test("user B cannot read, change or delete user A's entry", async () => {
  const id = await addFood(a, entry());
  expect(await getFood(b, id)).toBeNull();
  expect(await updateFood(b, id, entry({ name: 'Hacked' }))).toBe(false);
  expect(await deleteFood(b, id)).toBe(false);
  expect(await listFood(b, D)).toEqual([]);
  expect((await getFood(a, id))?.name).toBe('Rice');
});

test('owner can update and delete', async () => {
  const id = await addFood(a, entry());
  expect(await updateFood(a, id, entry({ name: 'Brown rice', calories: 216 }))).toBe(true);
  expect(await getFood(a, id)).toMatchObject({ id, name: 'Brown rice', calories: 216 });
  expect(await deleteFood(a, id)).toBe(true);
  expect(await getFood(a, id)).toBeNull();
});

test('goals default, save and validate', async () => {
  expect(DEFAULT_GOALS).toEqual({ calories: 2000, protein: 100, carbs: 250, fat: 65, water: 2000 });
  expect(await getGoals(a)).toEqual(DEFAULT_GOALS);
  await saveGoals(a, { calories: 1800, protein: 120, carbs: 180, fat: 60, water: 2500 });
  expect(await getGoals(a)).toEqual({ calories: 1800, protein: 120, carbs: 180, fat: 60, water: 2500 });
  expect(await getGoals(b)).toEqual(DEFAULT_GOALS);
  const raw = { calories: '1800', protein: '120', carbs: '180', fat: '60', water: '2500' };
  expect(parseGoals(raw)).toEqual({ calories: 1800, protein: 120, carbs: 180, fat: 60, water: 2500 });
  expect(parseGoals({ ...raw, calories: '100' })).toBeTypeOf('string');
  expect(parseGoals({ ...raw, water: '10001' })).toBeTypeOf('string');
});
