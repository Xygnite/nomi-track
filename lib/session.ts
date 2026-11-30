import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { userForToken, type User } from './auth';

const COOKIE = 'nt_session';
const TZ_COOKIE = 'nt_tz';

// cache(): the root layout, app layout and page all ask for the user; one session query per request.
export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? userForToken(token) : null;
});

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect('/login');
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== 'admin') redirect('/');
  return user;
}

export async function sessionToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE)?.value;
}

export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function setTimeZone(tz: string): Promise<void> {
  (await cookies()).set(TZ_COOKIE, tz.slice(0, 64), { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
}

export async function userTimeZone(): Promise<string> {
  return (await cookies()).get(TZ_COOKIE)?.value || 'UTC';
}
