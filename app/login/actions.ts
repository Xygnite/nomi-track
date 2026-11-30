'use server';

import { redirect } from 'next/navigation';
import { login } from '@/lib/auth';
import { setSessionCookie, setTimeZone } from '@/lib/session';

const MESSAGES = {
  invalid: 'Wrong username or password',
  locked: 'Too many tries. Try again in 15 minutes.',
  setup: 'Set ADMIN_USERNAME and ADMIN_PASSWORD (at least 8 characters) in Vercel to create the first admin.',
} as const;

export async function loginAction(
  _prev: { error?: string; username?: string },
  fd: FormData,
): Promise<{ error?: string; username?: string }> {
  const username = String(fd.get('username') ?? '');
  const res = await login(username, String(fd.get('password') ?? ''));
  if (!res.ok) return { error: MESSAGES[res.error], username };
  await setSessionCookie(res.token);
  const tz = String(fd.get('tz') ?? '');
  if (tz) await setTimeZone(tz);
  redirect('/');
}
