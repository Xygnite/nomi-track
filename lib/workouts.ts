import { query } from './db';
import { isIsoDate } from './dates';
import { latestWeight } from './body';
import { DEFAULT_KG, estimateBurn, isWorkoutKind, type WorkoutKind } from './exercise';

export type Workout = { id: number; kind: WorkoutKind; minutes: number; calories: number };

/** Adds a workout. `calories: null` saves the estimate from the user's latest weight. Returns the new id. */
export async function addWorkout(
  userId: number,
  w: { date: string; kind: string; minutes: number; calories: number | null },
): Promise<number> {
  if (!isWorkoutKind(w.kind)) throw new Error('Pick a workout type');
  if (!Number.isInteger(w.minutes) || w.minutes < 1 || w.minutes > 600) throw new Error('Minutes must be 1–600');
  if (w.calories !== null && (!Number.isFinite(w.calories) || w.calories < 0 || w.calories > 5000)) {
    throw new Error('Calories must be 0–5000');
  }
  if (!isIsoDate(w.date)) throw new Error('Pick a valid date');
  const calories = w.calories ?? estimateBurn(w.kind, w.minutes, (await latestWeight(userId)) ?? DEFAULT_KG);
  const [r] = await query<{ id: number }>(
    'insert into workouts (user_id, date, kind, minutes, calories) values ($1, $2, $3, $4, $5) returning id',
    [userId, w.date, w.kind, w.minutes, Math.round(calories)],
  );
  return r.id;
}

export async function listWorkouts(userId: number, date: string): Promise<Workout[]> {
  return query<Workout>(
    'select id, kind, minutes, calories from workouts where user_id = $1 and date = $2 order by id',
    [userId, date],
  );
}

export async function deleteWorkout(userId: number, id: number): Promise<boolean> {
  const rows = await query('delete from workouts where id = $1 and user_id = $2 returning id', [id, userId]);
  return rows.length > 0;
}
