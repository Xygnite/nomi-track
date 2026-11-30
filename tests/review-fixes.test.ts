import { test, expect, beforeEach, afterEach } from 'vitest';
import { randomBytes } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { freshDb } from './helpers/db';
import { query } from '@/lib/db';
import { ensureAdmin } from '@/lib/auth';
import { saveAiSettings, getAiSettingsPublic, getAiConfig } from '@/lib/ai-settings';
import { analyzeFoodImage } from '@/lib/ai';

let savedKey: string | undefined;
beforeEach(async () => {
  savedKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = randomBytes(32).toString('base64');
  await freshDb();
});
afterEach(() => {
  if (savedKey === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = savedKey;
});

function pagesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? pagesUnder(p) : f === 'page.tsx' ? [p] : [];
  });
}

test('every admin page checks for an admin itself, not only via the layout', () => {
  const pages = pagesUnder(path.join(__dirname, '../app/(app)/admin'));
  expect(pages.length).toBeGreaterThanOrEqual(2);
  for (const p of pages) expect(readFileSync(p, 'utf8'), p).toContain('await requireAdmin()');
});

test('a saved key that can no longer be decrypted does not crash settings or photo logging', async () => {
  await saveAiSettings({ preset: 'gemini', model: 'gemini-flash-latest', apiKey: 'AIza-old-key-9999' });
  process.env.ENCRYPTION_KEY = randomBytes(32).toString('base64'); // key rotated / different environment
  expect(await getAiSettingsPublic()).toEqual({ preset: 'gemini', model: 'gemini-flash-latest', keyLast4: null, keyUnreadable: true });
  expect(await getAiConfig()).toBeNull();
  const neverCalled = (async () => { throw new Error('should not call out'); }) as unknown as typeof fetch;
  await expect(analyzeFoodImage('data:image/jpeg;base64,AAAA', 'meal', neverCalled)).rejects.toMatchObject({ code: 'not-configured' });
  await saveAiSettings({ preset: 'gemini', model: 'gemini-flash-latest', apiKey: 'AIza-new-key-1234' });
  expect(await getAiSettingsPublic()).toMatchObject({ keyLast4: '1234', keyUnreadable: false });
});

test('ensureAdmin refuses an admin password shorter than 8 characters', async () => {
  expect(await ensureAdmin({ ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'short' })).toBe('missing-env');
  expect(await query('select * from users')).toEqual([]);
});
