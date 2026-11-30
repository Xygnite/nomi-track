import { query } from './db';
import { setHeight } from './body';
import { setWeight } from './weight';
import { saveGoals, type Goals } from './goals';
import { calculateGoals, type GoalProfile, type ProfileDraft } from './goal-profile';

export async function getProfileDraft(userId: number): Promise<ProfileDraft> {
  const [u] = await query<{ birth_year: number | null; sex: string | null; activity: string | null; aim: string | null; height_cm: number | null; kg: number | null }>(
    `select birth_year, sex, activity, aim, height_cm,
       (select kg from weight_entries w where w.user_id = u.id order by date desc limit 1) as kg
     from users u where id = $1`,
    [userId],
  );
  return {
    heightCm: u?.height_cm != null ? String(u.height_cm) : '',
    kg: u?.kg != null ? String(u.kg) : '',
    // shortcut: age from birth year can be a year off, fine for calorie estimates.
    age: u?.birth_year ? String(new Date().getFullYear() - u.birth_year) : '',
    sex: u?.sex ?? '',
    activity: u?.activity ?? 'light',
    aim: u?.aim ?? 'keep',
  };
}

/** Saves the first-login answers, height and today's weight, sets goals (the formula's unless given) and marks the account set up. */
export async function completeSetup(userId: number, p: GoalProfile, today: string, goals: Goals = calculateGoals(p)): Promise<Goals> {
  await setHeight(userId, p.heightCm);
  await setWeight(userId, today, p.kg);
  await saveGoals(userId, goals);
  await query('update users set birth_year = $2, sex = $3, activity = $4, aim = $5, set_up = true where id = $1', [
    userId, new Date().getFullYear() - p.age, p.sex, p.activity, p.aim,
  ]);
  return goals;
}

export async function skipSetup(userId: number): Promise<void> {
  await query('update users set set_up = true where id = $1', [userId]);
}
