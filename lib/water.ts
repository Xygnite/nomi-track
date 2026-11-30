import { query } from './db';
import { isIsoDate } from './dates';

export async function addWater(userId: number, date: string, ml: number): Promise<void> {
  if (!Number.isInteger(ml) || ml < 1 || ml > 5000) throw new Error('Enter between 1 and 5000 ml');
  if (!isIsoDate(date)) throw new Error('Pick a valid date');
  await query('insert into water_entries (user_id, date, ml) values ($1, $2, $3)', [userId, date, ml]);
}

export async function undoLastWater(userId: number, date: string): Promise<boolean> {
  const rows = await query(
    `delete from water_entries where id = (
       select id from water_entries where user_id = $1 and date = $2 order by id desc limit 1
     ) returning id`,
    [userId, date],
  );
  return rows.length > 0;
}

export async function waterTotal(userId: number, date: string): Promise<number> {
  const [r] = await query<{ ml: number }>(
    'select coalesce(sum(ml), 0)::int as ml from water_entries where user_id = $1 and date = $2',
    [userId, date],
  );
  return r.ml;
}
