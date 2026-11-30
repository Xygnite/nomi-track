import { test, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { freshDb } from './helpers/db';
import { createUser, setTheme, UserError } from '@/lib/users';
import { login, userForToken } from '@/lib/auth';
import { THEMES, DEFAULT_THEME, isTheme } from '@/lib/themes';

beforeEach(freshDb);

test('there are 5 themes and every one has a palette in globals.css', () => {
  expect(THEMES.map((t) => t.id)).toEqual(['peach', 'lavender', 'mint', 'strawberry', 'midnight']);
  expect(DEFAULT_THEME).toBe('peach');
  const css = readFileSync(path.join(__dirname, '../app/globals.css'), 'utf8');
  for (const t of THEMES) expect(css, t.id).toContain(`[data-theme='${t.id}']`);
});

test('isTheme', () => {
  expect(isTheme('mint')).toBe(true);
  expect(isTheme('neon')).toBe(false);
  expect(isTheme(undefined)).toBe(false);
});

test('new users get the default theme; setTheme saves it per user', async () => {
  const amy = await createUser('amy', 'amy password', 'user');
  const ben = await createUser('ben', 'ben password', 'user');
  expect(amy.theme).toBe('peach');
  await setTheme(amy.id, 'midnight');
  const res = await login('amy', 'amy password');
  if (!res.ok) throw new Error('login failed');
  expect((await userForToken(res.token))?.theme).toBe('midnight');
  const resB = await login('ben', 'ben password');
  if (!resB.ok) throw new Error('login failed');
  expect((await userForToken(resB.token))?.theme).toBe('peach');
  expect(ben.theme).toBe('peach');
});

test('setTheme rejects unknown themes', async () => {
  const amy = await createUser('amy', 'amy password', 'user');
  await expect(setTheme(amy.id, 'neon')).rejects.toBeInstanceOf(UserError);
});
