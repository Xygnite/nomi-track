import { test, expect, beforeEach } from 'vitest';
import { freshDb } from './helpers/db';
import { createUser } from '@/lib/users';
import { addWater, undoLastWater, waterTotal } from '@/lib/water';
import { setWeight, deleteWeight, listWeights } from '@/lib/weight';

let a: number;
let b: number;
const D = '2026-11-30';

beforeEach(async () => {
  await freshDb();
  a = (await createUser('amy', 'amy password', 'user')).id;
  b = (await createUser('ben', 'ben password', 'user')).id;
});

test('water totals add up per user and day', async () => {
  await addWater(a, D, 250);
  await addWater(a, D, 500);
  await addWater(a, '2026-11-29', 1000);
  await addWater(b, D, 300);
  expect(await waterTotal(a, D)).toBe(750);
  expect(await waterTotal(b, D)).toBe(300);
  expect(await waterTotal(a, '2026-11-28')).toBe(0);
});

test('water amount must be 1-5000 ml', async () => {
  await expect(addWater(a, D, 0)).rejects.toThrow('Enter between 1 and 5000 ml');
  await expect(addWater(a, D, 5001)).rejects.toThrow('Enter between 1 and 5000 ml');
  await expect(addWater(a, D, 2.5)).rejects.toThrow('Enter between 1 and 5000 ml');
  await expect(addWater(a, 'nope', 250)).rejects.toThrow();
});

test("undo removes only the latest entry of that user and day, never another user's", async () => {
  await addWater(a, D, 250);
  await addWater(a, D, 500);
  await addWater(b, D, 300);
  expect(await undoLastWater(a, D)).toBe(true);
  expect(await waterTotal(a, D)).toBe(250);
  expect(await undoLastWater(b, '2026-11-29')).toBe(false);
  expect(await undoLastWater(b, D)).toBe(true);
  expect(await undoLastWater(b, D)).toBe(false);
  expect(await waterTotal(a, D)).toBe(250);
});

test('same-day weight replaces the earlier one and rounds to 0.1', async () => {
  await setWeight(a, D, 72.5);
  await setWeight(a, D, 72.345);
  expect(await listWeights(a, D)).toEqual([{ date: D, kg: 72.3 }]);
});

test('weight must be 20-400 kg', async () => {
  await expect(setWeight(a, D, 19.9)).rejects.toThrow('Enter a weight between 20 and 400 kg');
  await expect(setWeight(a, D, 400.1)).rejects.toThrow('Enter a weight between 20 and 400 kg');
  await expect(setWeight(a, D, NaN)).rejects.toThrow('Enter a weight between 20 and 400 kg');
});

test('weights list ascending from a date', async () => {
  await setWeight(a, '2026-11-30', 71);
  await setWeight(a, '2026-11-01', 73);
  await setWeight(a, '2026-10-01', 75);
  await setWeight(b, '2026-11-15', 90);
  expect(await listWeights(a, '2026-11-01')).toEqual([
    { date: '2026-11-01', kg: 73 },
    { date: '2026-11-30', kg: 71 },
  ]);
});

test("B can't delete A's weight", async () => {
  await setWeight(a, D, 70);
  expect(await deleteWeight(b, D)).toBe(false);
  expect(await listWeights(a, D)).toHaveLength(1);
  expect(await deleteWeight(a, D)).toBe(true);
  expect(await listWeights(a, D)).toEqual([]);
});
