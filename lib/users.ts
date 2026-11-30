import { query } from './db';
import { endSessions, normalizeUsername, type User } from './auth';
import { hashPassword, passwordProblem, verifyPassword } from './password';
import { isTheme } from './themes';

export class UserError extends Error {}

const USER_COLUMNS = 'id, username, role, enabled, theme, set_up';

function checkPassword(pw: string) {
  const problem = passwordProblem(pw);
  if (problem) throw new UserError(problem);
}

function checkNotSelf(actorId: number, userId: number) {
  if (actorId === userId) throw new UserError("You can't do that to your own account");
}

export async function listUsers(): Promise<User[]> {
  return query<User>(`select ${USER_COLUMNS} from users order by id`);
}

export async function createUser(username: string, password: string, role: User['role']): Promise<User> {
  const name = normalizeUsername(username);
  if (!/^[a-z0-9_.-]{3,32}$/.test(name)) {
    throw new UserError('Username must be 3–32 characters: letters, numbers, _ . or -');
  }
  checkPassword(password);
  if (role !== 'admin' && role !== 'user') throw new UserError('Unknown role');
  const [u] = await query<User>(
    `insert into users (username, password_hash, role) values ($1, $2, $3)
     on conflict (username) do nothing returning ${USER_COLUMNS}`,
    [name, await hashPassword(password), role],
  );
  if (!u) throw new UserError('That username is taken');
  return u;
}

export async function resetPassword(userId: number, password: string): Promise<void> {
  checkPassword(password);
  await query('update users set password_hash = $2, failed_logins = 0, locked_until = null where id = $1', [
    userId,
    await hashPassword(password),
  ]);
  await endSessions(userId);
}

export async function changeOwnPassword(userId: number, current: string, next: string): Promise<void> {
  const [u] = await query<{ password_hash: string }>('select password_hash from users where id = $1', [userId]);
  if (!u || !(await verifyPassword(current, u.password_hash))) throw new UserError('Current password is wrong');
  checkPassword(next);
  await query('update users set password_hash = $2 where id = $1', [userId, await hashPassword(next)]);
}

export async function setEnabled(actorId: number, userId: number, enabled: boolean): Promise<void> {
  checkNotSelf(actorId, userId);
  await query('update users set enabled = $2 where id = $1', [userId, enabled]);
  if (!enabled) await endSessions(userId);
}

export async function setRole(actorId: number, userId: number, role: User['role']): Promise<void> {
  checkNotSelf(actorId, userId);
  if (role !== 'admin' && role !== 'user') throw new UserError('Unknown role');
  await query('update users set role = $2 where id = $1', [userId, role]);
}

export async function setTheme(userId: number, theme: string): Promise<void> {
  if (!isTheme(theme)) throw new UserError('Unknown theme');
  await query('update users set theme = $2 where id = $1', [userId, theme]);
}
