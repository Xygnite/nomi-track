import { neon } from '@neondatabase/serverless';

type QueryFn = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

let sql: ReturnType<typeof neon> | null = null;
let override: QueryFn | null = null;

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  if (override) return override<T>(text, params);
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  sql ??= neon(process.env.DATABASE_URL);
  return (await sql.query(text, params)) as T[];
}

export function setQueryForTests(fn: QueryFn | null): void {
  override = fn;
}
