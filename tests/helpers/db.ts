import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { setQueryForTests } from '@/lib/db';

const schema = readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8');
let db: PGlite;

export async function freshDb(): Promise<void> {
  db = new PGlite();
  await db.exec(schema);
  setQueryForTests(async <T>(text: string, params: unknown[] = []) => (await db.query<T>(text, params)).rows);
}

/** Runs db/schema.sql again on the current database, as a redeploy does. */
export async function rerunSchema(): Promise<void> {
  await db.exec(schema);
}
