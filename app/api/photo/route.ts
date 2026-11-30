import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
import { AiError, analyzeFoodImage } from '@/lib/ai';

// Several AI services may be tried in turn (25 s each), so allow longer than the default.
export const maxDuration = 90;

const MAX_CHARS = 4 * 1024 * 1024;
const STATUS = { 'not-configured': 409, 'rate-limited': 429, failed: 502 } as const;

export async function POST(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: 'Please log in again' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const image = body?.image;
  const mode = body?.mode === 'label' ? 'label' : 'meal';
  if (typeof image !== 'string' || !image.startsWith('data:image/jpeg;base64,') || image.length > MAX_CHARS) {
    return NextResponse.json({ error: 'Please send a JPEG photo under 4 MB' }, { status: 400 });
  }
  try {
    return NextResponse.json({ items: await analyzeFoodImage(image, mode) });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: STATUS[e.code] });
    throw e;
  }
}
