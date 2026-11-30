import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
import { AiError, analyzeFoodText } from '@/lib/ai';

// Several AI services may be tried in turn (25 s each), so allow longer than the default.
export const maxDuration = 90;

const MAX_CHARS = 300;
const STATUS = { 'not-configured': 409, 'rate-limited': 429, failed: 502 } as const;

export async function POST(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: 'Please log in again' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > MAX_CHARS) {
    return NextResponse.json({ error: `Describe what you ate in up to ${MAX_CHARS} characters` }, { status: 400 });
  }
  try {
    return NextResponse.json({ items: await analyzeFoodText(text) });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: STATUS[e.code] });
    throw e;
  }
}
