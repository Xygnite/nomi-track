import { neon } from '@neondatabase/serverless';

type QueryFn = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

let sql: ReturnType<typeof neon> | null = null;
let override: QueryFn | null = null;
let devDb: Promise<QueryFn> | null = null;

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  if (override) return override<T>(text, params);
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV !== 'development') throw new Error('DATABASE_URL is not set');
    devDb ??= localDevDb();
    return (await devDb)<T>(text, params);
  }
  sql ??= neon(process.env.DATABASE_URL);
  return (await sql.query(text, params)) as T[];
}

export function setQueryForTests(fn: QueryFn | null): void {
  override = fn;
}

// ponytail: `next dev` without DATABASE_URL uses an in-process Postgres saved in .pglite/ so screens can be
// tried before Neon is connected. Never used in production builds.
async function localDevDb(): Promise<QueryFn> {
  const [{ PGlite }, fs] = await Promise.all([import('@electric-sql/pglite'), import('node:fs')]);
  const db = new PGlite('./.pglite');
  await db.exec(fs.readFileSync('./db/schema.sql', 'utf8'));
  return async <T>(text: string, params: unknown[] = []) => (await db.query<T>(text, params)).rows;
}
