import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { setQueryForTests } from '@/lib/db';

const schema = readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8');

export async function freshDb(): Promise<void> {
  const db = new PGlite();
  await db.exec(schema);
  setQueryForTests(async <T>(text: string, params: unknown[] = []) => (await db.query<T>(text, params)).rows);
}
