import { test, expect, beforeEach } from 'vitest';
import { freshDb } from './helpers/db';
import { query } from '@/lib/db';
import { hashPassword, verifyPassword, passwordProblem } from '@/lib/password';
import { ensureAdmin, login, userForToken, logout, endSessions } from '@/lib/auth';
import { todayIn, pickDate, addDays, isIsoDate } from '@/lib/dates';

const env = { ADMIN_USERNAME: 'Admin', ADMIN_PASSWORD: 'correct horse' };

beforeEach(async () => {
  await freshDb();
});

async function seedAdmin() {
  expect(await ensureAdmin(env)).toBe('created');
}

test('hash then verify', async () => {
  const h1 = await hashPassword('secret123');
  const h2 = await hashPassword('secret123');
  expect(h1).not.toBe(h2);
  expect(h1.startsWith('scrypt$')).toBe(true);
  expect(await verifyPassword('secret123', h1)).toBe(true);
  expect(await verifyPassword('secret124', h1)).toBe(false);
  expect(await verifyPassword('secret123', 'garbage')).toBe(false);
});

test('passwordProblem requires 8 characters', () => {
  expect(passwordProblem('1234567')).toBe('Password must be at least 8 characters');
  expect(passwordProblem('12345678')).toBeNull();
});

test('ensureAdmin creates the first admin from env', async () => {
  await seedAdmin();
  expect(await ensureAdmin(env)).toBe('exists');
  const rows = await query<{ username: string; role: string }>('select username, role from users');
  expect(rows).toEqual([{ username: 'admin', role: 'admin' }]);
});

test('ensureAdmin with no env and no users creates nothing', async () => {
  expect(await ensureAdmin({})).toBe('missing-env');
  expect(await query('select * from users')).toEqual([]);
});

test('login with no users and no env returns setup', async () => {
  const saved = { u: process.env.ADMIN_USERNAME, p: process.env.ADMIN_PASSWORD };
  delete process.env.ADMIN_USERNAME;
  delete process.env.ADMIN_PASSWORD;
  try {
    expect(await login('admin', 'whatever1')).toEqual({ ok: false, error: 'setup' });
  } finally {
    if (saved.u) process.env.ADMIN_USERNAME = saved.u;
    if (saved.p) process.env.ADMIN_PASSWORD = saved.p;
  }
});

test('login succeeds and token resolves to the user', async () => {
  await seedAdmin();
  const res = await login('Admin ', 'correct horse');
  expect(res.ok).toBe(true);
  if (!res.ok) return;
  const user = await userForToken(res.token);
  expect(user).toMatchObject({ username: 'admin', role: 'admin', enabled: true });
  const stored = await query<{ token_hash: string }>('select token_hash from sessions');
  expect(stored[0].token_hash).not.toBe(res.token);
});

test('wrong password is invalid', async () => {
  await seedAdmin();
  expect(await login('admin', 'nope nope')).toEqual({ ok: false, error: 'invalid' });
  expect(await login('nobody', 'nope nope')).toEqual({ ok: false, error: 'invalid' });
});

test('5 wrong passwords lock the account', async () => {
  await seedAdmin();
  for (let i = 0; i < 5; i++) expect(await login('admin', 'wrong pass')).toEqual({ ok: false, error: 'invalid' });
  expect(await login('admin', 'correct horse')).toEqual({ ok: false, error: 'locked' });
  await query("update users set locked_until = now() - interval '1 minute'");
  expect((await login('admin', 'correct horse')).ok).toBe(true);
  const [u] = await query<{ failed_logins: number }>('select failed_logins from users');
  expect(u.failed_logins).toBe(0);
});

test('disabled user cannot log in and their sessions end', async () => {
  await seedAdmin();
  const res = await login('admin', 'correct horse');
  if (!res.ok) throw new Error('login failed');
  await query('update users set enabled = false');
  expect(await login('admin', 'correct horse')).toEqual({ ok: false, error: 'invalid' });
  expect(await userForToken(res.token)).toBeNull();
  await query('update users set enabled = true');
  const [u] = await query<{ id: number }>('select id from users');
  await endSessions(u.id);
  expect(await userForToken(res.token)).toBeNull();
});

test('expired session does not resolve, logout ends session', async () => {
  await seedAdmin();
  const a = await login('admin', 'correct horse');
  const b = await login('admin', 'correct horse');
  if (!a.ok || !b.ok) throw new Error('login failed');
  await query("update sessions set expires_at = now() - interval '1 second'");
  expect(await userForToken(a.token)).toBeNull();
  const c = await login('admin', 'correct horse');
  if (!c.ok) throw new Error('login failed');
  await logout(c.token);
  expect(await userForToken(c.token)).toBeNull();
  expect(await userForToken('')).toBeNull();
});

test('session expires 30 days out', async () => {
  await seedAdmin();
  await login('admin', 'correct horse');
  const [s] = await query<{ days: number }>(
    "select round(extract(epoch from (expires_at - now())) / 86400)::int as days from sessions",
  );
  expect(s.days).toBe(30);
});

test('dates', () => {
  expect(todayIn('Asia/Jakarta', new Date('2026-11-30T18:30:00Z'))).toBe('2026-12-01');
  expect(todayIn('America/Los_Angeles', new Date('2026-12-01T05:00:00Z'))).toBe('2026-11-30');
  expect(todayIn('nope', new Date('2026-11-30T18:30:00Z'))).toBe('2026-11-30');
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  expect(isIsoDate('2026-02-30')).toBe(false);
  expect(isIsoDate('2026-02-28')).toBe(true);
  expect(isIsoDate(42)).toBe(false);
  const today = todayIn('UTC');
  expect(pickDate('2026-02-30', 'UTC')).toBe(today);
  expect(pickDate(undefined, 'UTC')).toBe(today);
  expect(pickDate('2026-05-04', 'UTC')).toBe('2026-05-04');
});
