import { test, expect, beforeEach } from 'vitest';
import { freshDb } from './helpers/db';
import { query } from '@/lib/db';
import { ensureAdmin, login, userForToken } from '@/lib/auth';
import {
  listUsers, createUser, resetPassword, changeOwnPassword, setEnabled, setRole, UserError,
} from '@/lib/users';

let adminId: number;

beforeEach(async () => {
  await freshDb();
  await ensureAdmin({ ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'admin pass 1' });
  adminId = (await listUsers())[0].id;
});

async function tokenFor(username: string, password: string) {
  const res = await login(username, password);
  if (!res.ok) throw new Error(`login failed: ${res.error}`);
  return res.token;
}

test('create and list users', async () => {
  const u = await createUser(' Bob.Smith ', 'bob password', 'user');
  expect(u).toMatchObject({ username: 'bob.smith', role: 'user', enabled: true });
  expect((await listUsers()).map((x) => x.username)).toEqual(['admin', 'bob.smith']);
});

test('duplicate username in any case is rejected', async () => {
  await createUser('bob', 'bob password', 'user');
  await expect(createUser('BOB', 'other password', 'user')).rejects.toThrow('That username is taken');
});

test('bad username and short password are rejected', async () => {
  await expect(createUser('a b', 'long enough', 'user')).rejects.toBeInstanceOf(UserError);
  await expect(createUser('ab', 'long enough', 'user')).rejects.toBeInstanceOf(UserError);
  await expect(createUser('bob', 'short', 'user')).rejects.toThrow('Password must be at least 8 characters');
});

test('reset password lets the new one log in and ends old sessions', async () => {
  const bob = await createUser('bob', 'bob password', 'user');
  const old = await tokenFor('bob', 'bob password');
  await resetPassword(bob.id, 'new password');
  expect(await userForToken(old)).toBeNull();
  expect((await login('bob', 'bob password')).ok).toBe(false);
  expect((await login('bob', 'new password')).ok).toBe(true);
  await expect(resetPassword(bob.id, 'short')).rejects.toBeInstanceOf(UserError);
});

test('admin cannot disable or demote themself', async () => {
  await expect(setEnabled(adminId, adminId, false)).rejects.toThrow("You can't do that to your own account");
  await expect(setRole(adminId, adminId, 'user')).rejects.toThrow("You can't do that to your own account");
  const [me] = await listUsers();
  expect(me).toMatchObject({ role: 'admin', enabled: true });
});

test('disabling another user ends their sessions; enabling lets them back in', async () => {
  const bob = await createUser('bob', 'bob password', 'user');
  const t = await tokenFor('bob', 'bob password');
  await setEnabled(adminId, bob.id, false);
  expect(await userForToken(t)).toBeNull();
  expect((await login('bob', 'bob password')).ok).toBe(false);
  await setEnabled(adminId, bob.id, true);
  expect((await login('bob', 'bob password')).ok).toBe(true);
});

test('setRole promotes another user', async () => {
  const bob = await createUser('bob', 'bob password', 'user');
  await setRole(adminId, bob.id, 'admin');
  expect((await listUsers())[1].role).toBe('admin');
});

test('changeOwnPassword checks the current password', async () => {
  const [before] = await query<{ password_hash: string }>('select password_hash from users where id = $1', [adminId]);
  await expect(changeOwnPassword(adminId, 'wrong one', 'next password')).rejects.toThrow('Current password is wrong');
  const [after] = await query<{ password_hash: string }>('select password_hash from users where id = $1', [adminId]);
  expect(after.password_hash).toBe(before.password_hash);
  await changeOwnPassword(adminId, 'admin pass 1', 'next password');
  expect((await login('admin', 'next password')).ok).toBe(true);
});
