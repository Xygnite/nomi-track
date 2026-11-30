import { createHash, randomBytes } from 'node:crypto';
import { query } from './db';
import { hashPassword, passwordProblem, verifyPassword } from './password';
import type { Theme } from './themes';

export type User = { id: number; username: string; role: 'admin' | 'user'; enabled: boolean; theme: Theme; set_up: boolean };

export const MAX_FAILED_LOGINS = 5;
const SESSION_DAYS = 30;

export const normalizeUsername = (u: string) => u.trim().toLowerCase();
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export async function ensureAdmin(
  env: Record<string, string | undefined> = process.env,
): Promise<'exists' | 'created' | 'missing-env'> {
  const [{ n }] = await query<{ n: number }>('select count(*)::int as n from users');
  if (n > 0) return 'exists';
  if (!env.ADMIN_USERNAME?.trim() || !env.ADMIN_PASSWORD || passwordProblem(env.ADMIN_PASSWORD)) return 'missing-env';
  await query(
    "insert into users (username, password_hash, role) values ($1, $2, 'admin') on conflict (username) do nothing",
    [normalizeUsername(env.ADMIN_USERNAME), await hashPassword(env.ADMIN_PASSWORD)],
  );
  return 'created';
}

export async function login(
  username: string,
  password: string,
): Promise<{ ok: true; token: string } | { ok: false; error: 'invalid' | 'locked' | 'setup' }> {
  if ((await ensureAdmin(process.env)) === 'missing-env') return { ok: false, error: 'setup' };
  const [u] = await query<{ id: number; password_hash: string; enabled: boolean; locked: boolean }>(
    'select id, password_hash, enabled, coalesce(locked_until > now(), false) as locked from users where username = $1',
    [normalizeUsername(username)],
  );
  if (!u) return { ok: false, error: 'invalid' };
  if (u.locked) return { ok: false, error: 'locked' };
  if (!u.enabled) return { ok: false, error: 'invalid' };
  if (!(await verifyPassword(password, u.password_hash))) {
    // The 5th miss locks the account for 15 minutes and resets the counter.
    await query(
      `update users set
         locked_until = case when failed_logins + 1 >= $2 then now() + interval '15 minutes' else locked_until end,
         failed_logins = case when failed_logins + 1 >= $2 then 0 else failed_logins + 1 end
       where id = $1`,
      [u.id, MAX_FAILED_LOGINS],
    );
    return { ok: false, error: 'invalid' };
  }
  await query('update users set failed_logins = 0, locked_until = null where id = $1', [u.id]);
  const token = randomBytes(32).toString('base64url');
  await query(
    `insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '${SESSION_DAYS} days')`,
    [hashToken(token), u.id],
  );
  return { ok: true, token };
}

export async function userForToken(token: string): Promise<User | null> {
  if (!token) return null;
  const [u] = await query<User>(
    `select u.id, u.username, u.role, u.enabled, u.theme, u.set_up from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now() and u.enabled`,
    [hashToken(token)],
  );
  return u ?? null;
}

export async function logout(token: string): Promise<void> {
  await query('delete from sessions where token_hash = $1', [hashToken(token)]);
}

export async function endSessions(userId: number): Promise<void> {
  await query('delete from sessions where user_id = $1', [userId]);
}
