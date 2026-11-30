import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
import { AiError, suggestGoals } from '@/lib/ai';
import { parseGoalProfile } from '@/lib/goal-profile';

// Several AI services may be tried in turn (25 s each), so allow longer than the default.
export const maxDuration = 90;

const STATUS = { 'not-configured': 409, 'rate-limited': 429, failed: 502 } as const;

export async function POST(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: 'Please log in again' }, { status: 401 });
  const profile = parseGoalProfile((await req.json().catch(() => null)) ?? {});
  if (typeof profile === 'string') return NextResponse.json({ error: profile }, { status: 400 });
  try {
    const suggestion = await suggestGoals(profile);
    if (!suggestion) return NextResponse.json({ error: "The AI's answer didn't make sense. Try again." }, { status: 502 });
    return NextResponse.json(suggestion);
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: STATUS[e.code] });
    throw e;
  }
}
