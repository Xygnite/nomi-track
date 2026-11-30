import { test, expect, beforeEach } from 'vitest';
import { freshDb } from './helpers/db';
import { createUser } from '@/lib/users';
import { setWeight } from '@/lib/weight';
import { bmi, bmiCategory, getHeight, setHeight, latestWeight } from '@/lib/body';
import { estimateBurn } from '@/lib/exercise';
import { addWorkout, deleteWorkout, listWorkouts } from '@/lib/workouts';
import { currentFast, deleteFast, endFast, listFasts, setFastStart, startFast } from '@/lib/fasting';

let a: number;
let b: number;
const D = '2026-11-30';
const H = 3600_000;

beforeEach(async () => {
  await freshDb();
  a = (await createUser('amy', 'amy password', 'user')).id;
  b = (await createUser('ben', 'ben password', 'user')).id;
});

// --- height and BMI ---

test('BMI is kg / m² to one decimal, with WHO bands', () => {
  expect(bmi(70, 175)).toBe(22.9);
  expect(bmiCategory(18.4)).toBe('Underweight');
  expect(bmiCategory(18.5)).toBe('Healthy');
  expect(bmiCategory(24.9)).toBe('Healthy');
  expect(bmiCategory(25)).toBe('Overweight');
  expect(bmiCategory(30)).toBe('Obese');
});

test('height is saved per user and must be 100-250 cm', async () => {
  expect(await getHeight(a)).toBeNull();
  await setHeight(a, 172.25);
  expect(await getHeight(a)).toBe(172.3);
  expect(await getHeight(b)).toBeNull();
  await expect(setHeight(a, 99)).rejects.toThrow('Enter a height between 100 and 250 cm');
  await expect(setHeight(a, 251)).rejects.toThrow('Enter a height between 100 and 250 cm');
  await expect(setHeight(a, NaN)).rejects.toThrow('Enter a height between 100 and 250 cm');
});

test('latest weight is the most recent date, per user', async () => {
  expect(await latestWeight(a)).toBeNull();
  await setWeight(a, '2026-11-01', 75);
  await setWeight(a, '2026-11-20', 73);
  await setWeight(b, '2026-11-25', 90);
  expect(await latestWeight(a)).toBe(73);
});

// --- workouts ---

test('burn estimate is MET x kg x hours', () => {
  expect(estimateBurn('run', 30, 70)).toBe(Math.round(9.8 * 70 * 0.5));
  expect(estimateBurn('walk', 60, 80)).toBe(Math.round(3.5 * 80));
});

test('workouts are listed per user and day, and blank calories use the estimate', async () => {
  await setWeight(a, D, 80);
  await addWorkout(a, { date: D, kind: 'walk', minutes: 60, calories: null });
  await addWorkout(a, { date: D, kind: 'strength', minutes: 45, calories: 200 });
  await addWorkout(a, { date: '2026-11-29', kind: 'run', minutes: 20, calories: 150 });
  await addWorkout(b, { date: D, kind: 'yoga', minutes: 30, calories: 90 });
  const list = await listWorkouts(a, D);
  expect(list.map((w) => [w.kind, w.minutes, w.calories])).toEqual([
    ['walk', 60, 280],
    ['strength', 45, 200],
  ]);
});

test('workout input is checked', async () => {
  const ok = { date: D, kind: 'run', minutes: 30, calories: 100 };
  await expect(addWorkout(a, { ...ok, kind: 'flying' })).rejects.toThrow('Pick a workout type');
  await expect(addWorkout(a, { ...ok, minutes: 0 })).rejects.toThrow('Minutes must be 1–600');
  await expect(addWorkout(a, { ...ok, minutes: 601 })).rejects.toThrow('Minutes must be 1–600');
  await expect(addWorkout(a, { ...ok, calories: 5001 })).rejects.toThrow('Calories must be 0–5000');
  await expect(addWorkout(a, { ...ok, date: 'nope' })).rejects.toThrow('Pick a valid date');
});

test("B can't delete A's workout", async () => {
  const id = await addWorkout(a, { date: D, kind: 'run', minutes: 30, calories: 300 });
  expect(await deleteWorkout(b, id)).toBe(false);
  expect(await deleteWorkout(a, id)).toBe(true);
  expect(await listWorkouts(a, D)).toEqual([]);
});

// --- fasting ---

test('start, see and end a fast', async () => {
  const t0 = new Date('2026-11-30T20:00:00Z');
  expect(await currentFast(a)).toBeNull();
  await startFast(a, 16, t0);
  expect(await currentFast(a)).toMatchObject({ targetHours: 16, startedAt: t0.toISOString() });
  expect(await currentFast(b)).toBeNull();
  expect(await endFast(a, new Date(t0.getTime() + 17 * H))).toBe(true);
  expect(await currentFast(a)).toBeNull();
  const [f] = await listFasts(a);
  expect(f).toMatchObject({ targetHours: 16, startedAt: t0.toISOString(), endedAt: new Date(t0.getTime() + 17 * H).toISOString() });
});

test('only one fast runs at a time, and ending with none running is a no-op', async () => {
  await startFast(a, 16);
  await expect(startFast(a, 18)).rejects.toThrow('A fast is already running');
  await startFast(b, 14);
  expect(await endFast(a)).toBe(true);
  expect(await endFast(a)).toBe(false);
});

test('fast target must be 12-24 hours', async () => {
  await expect(startFast(a, 11)).rejects.toThrow('Target must be 12–24 hours');
  await expect(startFast(a, 25)).rejects.toThrow('Target must be 12–24 hours');
});

test('the start time of the running fast can be moved back, not into the future or past 72 h', async () => {
  const now = new Date('2026-11-30T20:00:00Z');
  await startFast(a, 16, now);
  const earlier = new Date(now.getTime() - 2 * H);
  await setFastStart(a, earlier, now);
  expect((await currentFast(a))?.startedAt).toBe(earlier.toISOString());
  await expect(setFastStart(a, new Date(now.getTime() + 60_000), now)).rejects.toThrow("Start can't be in the future");
  await expect(setFastStart(a, new Date(now.getTime() - 73 * H), now)).rejects.toThrow('Start must be within the last 72 hours');
  await expect(setFastStart(b, earlier, now)).rejects.toThrow('No fast is running');
});

test('fast history is newest first, capped at 20, and only deletable by its owner', async () => {
  const t0 = new Date('2026-10-01T20:00:00Z').getTime();
  for (let i = 0; i < 22; i++) {
    await startFast(a, 16, new Date(t0 + i * 24 * H));
    await endFast(a, new Date(t0 + i * 24 * H + 16 * H));
  }
  const list = await listFasts(a);
  expect(list).toHaveLength(20);
  expect(list[0].startedAt).toBe(new Date(t0 + 21 * 24 * H).toISOString());
  expect(await deleteFast(b, list[0].id)).toBe(false);
  expect(await deleteFast(a, list[0].id)).toBe(true);
  expect((await listFasts(a))[0].startedAt).toBe(new Date(t0 + 20 * 24 * H).toISOString());
});
