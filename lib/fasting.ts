import { query } from './db';

export type Fast = { id: number; startedAt: string; endedAt: string | null; targetHours: number };

const H = 3600_000;
const MAX_BACK_HOURS = 72;

type Row = { id: number; started_at: Date | string; ended_at: Date | string | null; target_hours: number };
const iso = (d: Date | string) => new Date(d).toISOString();
const toFast = (r: Row): Fast => ({
  id: r.id,
  startedAt: iso(r.started_at),
  endedAt: r.ended_at === null ? null : iso(r.ended_at),
  targetHours: r.target_hours,
});
const COLS = 'id, started_at, ended_at, target_hours';

function checkTime(d: Date) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) throw new Error('Pick a valid time');
}

export async function startFast(userId: number, targetHours: number, at: Date = new Date()): Promise<void> {
  if (!Number.isInteger(targetHours) || targetHours < 12 || targetHours > 24) throw new Error('Target must be 12–24 hours');
  checkTime(at);
  // The partial unique index also stops a double tap from starting two.
  const rows = await query(
    `insert into fasts (user_id, started_at, target_hours) values ($1, $2, $3)
     on conflict do nothing returning id`,
    [userId, at.toISOString(), targetHours],
  );
  if (rows.length === 0) throw new Error('A fast is already running');
}

export async function endFast(userId: number, at: Date = new Date()): Promise<boolean> {
  checkTime(at);
  const rows = await query(
    'update fasts set ended_at = greatest($2::timestamptz, started_at) where user_id = $1 and ended_at is null returning id',
    [userId, at.toISOString()],
  );
  return rows.length > 0;
}

/** Moves the running fast's start, for when the user forgot to tap Start. */
export async function setFastStart(userId: number, start: Date, now: Date = new Date()): Promise<void> {
  checkTime(start);
  if (start.getTime() > now.getTime()) throw new Error("Start can't be in the future");
  if (now.getTime() - start.getTime() > MAX_BACK_HOURS * H) throw new Error('Start must be within the last 72 hours');
  const rows = await query('update fasts set started_at = $2 where user_id = $1 and ended_at is null returning id', [
    userId,
    start.toISOString(),
  ]);
  if (rows.length === 0) throw new Error('No fast is running');
}

export async function currentFast(userId: number): Promise<Fast | null> {
  const [r] = await query<Row>(`select ${COLS} from fasts where user_id = $1 and ended_at is null`, [userId]);
  return r ? toFast(r) : null;
}

/** The last 20 finished fasts, newest first. */
export async function listFasts(userId: number): Promise<Fast[]> {
  const rows = await query<Row>(
    `select ${COLS} from fasts where user_id = $1 and ended_at is not null order by started_at desc limit 20`,
    [userId],
  );
  return rows.map(toFast);
}

export async function deleteFast(userId: number, id: number): Promise<boolean> {
  const rows = await query('delete from fasts where id = $1 and user_id = $2 returning id', [id, userId]);
  return rows.length > 0;
}
