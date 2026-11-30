import { test, expect, beforeEach } from 'vitest';
import { freshDb } from './helpers/db';
import { createUser } from '@/lib/users';
import { getGoals } from '@/lib/goals';
import { getHeight, latestWeight } from '@/lib/body';
import { calculateGoals, parseGoalProfile } from '@/lib/goal-profile';
import { completeSetup, getProfileDraft, skipSetup } from '@/lib/profile';
import { query } from '@/lib/db';

const amy = { heightCm: 165, kg: 60, age: 30, sex: 'female', activity: 'light', aim: 'keep' } as const;
let a: number;

beforeEach(async () => {
  await freshDb();
  a = (await createUser('amy', 'amy password', 'user')).id;
});

test('parseGoalProfile checks height and weight as well as the answers', () => {
  expect(parseGoalProfile({ ...amy, heightCm: '165', kg: '60,5' })).toEqual({ ...amy, kg: 60.5 });
  expect(parseGoalProfile({ ...amy, heightCm: '' })).toMatch(/height between 100 and 250/);
  expect(parseGoalProfile({ ...amy, kg: 19 })).toMatch(/weight between 20 and 400/);
  expect(parseGoalProfile({ ...amy, age: 12 })).toMatch(/Age/);
});

test('calculateGoals follows Mifflin-St Jeor with an activity factor and the aim', () => {
  // rest = 600 + 1031.25 - 150 - 161 = 1320.25, times 1.375 = 1815
  expect(calculateGoals(amy)).toEqual({ calories: 1820, protein: 72, carbs: 246, fat: 61, water: 2100 });
  expect(calculateGoals({ ...amy, aim: 'lose' }).calories).toBe(1320);
  expect(calculateGoals({ ...amy, aim: 'gain' }).calories).toBe(2120);
  expect(calculateGoals({ ...amy, kg: 40, aim: 'lose', activity: 'sitting' }).calories).toBe(1200);
  // protein is capped at the weight for a BMI of 25, water at 4 l
  const big = calculateGoals({ ...amy, kg: 200, aim: 'lose' });
  expect(big.protein).toBe(Math.round(25 * 1.65 ** 2 * 1.6));
  expect(big.water).toBe(4000);
});

test('new accounts need setup, and completing it saves body, answers and goals', async () => {
  const [u] = await query<{ set_up: boolean }>('select set_up from users where id = $1', [a]);
  expect(u.set_up).toBe(false);
  expect(await getProfileDraft(a)).toEqual({ heightCm: '', kg: '', age: '', sex: '', activity: 'light', aim: 'keep' });

  const goals = await completeSetup(a, { ...amy, aim: 'lose' }, '2026-11-30');
  expect(await getGoals(a)).toEqual(goals);
  expect(await getHeight(a)).toBe(165);
  expect(await latestWeight(a)).toBe(60);
  expect(await getProfileDraft(a)).toEqual({ heightCm: '165', kg: '60', age: '30', sex: 'female', activity: 'light', aim: 'lose' });
  const [after] = await query<{ set_up: boolean }>('select set_up from users where id = $1', [a]);
  expect(after.set_up).toBe(true);
});

test('skipping setup marks the account set up and saves nothing else', async () => {
  await skipSetup(a);
  const [u] = await query<{ set_up: boolean; height_cm: number | null }>('select set_up, height_cm from users where id = $1', [a]);
  expect(u).toEqual({ set_up: true, height_cm: null });
});

test('setup saves the goals it is given, such as the AI suggestion, instead of the formula', async () => {
  const fromAi = { calories: 1700, protein: 90, carbs: 200, fat: 60, water: 2200 };
  await completeSetup(a, amy, '2026-11-30', fromAi);
  expect(await getGoals(a)).toEqual(fromAi);
});
