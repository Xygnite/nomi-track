import { query } from './db';
import { isIsoDate } from './dates';

export async function setWeight(userId: number, date: string, kg: number): Promise<void> {
  if (!Number.isFinite(kg) || kg < 20 || kg > 400) throw new Error('Enter a weight between 20 and 400 kg');
  if (!isIsoDate(date)) throw new Error('Pick a valid date');
  await query(
    `insert into weight_entries (user_id, date, kg) values ($1, $2, $3)
     on conflict (user_id, date) do update set kg = $3`,
    [userId, date, Math.round(kg * 10) / 10],
  );
}

export async function deleteWeight(userId: number, date: string): Promise<boolean> {
  const rows = await query('delete from weight_entries where user_id = $1 and date = $2 returning date', [userId, date]);
  return rows.length > 0;
}

export async function listWeights(userId: number, fromDate: string): Promise<{ date: string; kg: number }[]> {
  return query<{ date: string; kg: number }>(
    'select date::text as date, kg from weight_entries where user_id = $1 and date >= $2 order by date',
    [userId, fromDate],
  );
}
