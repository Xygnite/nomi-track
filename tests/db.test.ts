import { test, expect } from 'vitest';
import { freshDb } from './helpers/db';
import { query } from '@/lib/db';

test('schema loads and query returns rows', async () => {
  await freshDb();
  await query("insert into users (username, password_hash, role) values ($1, 'x', 'user')", ['amy']);
  const rows = await query<{ username: string }>('select username from users');
  expect(rows).toEqual([{ username: 'amy' }]);
});
