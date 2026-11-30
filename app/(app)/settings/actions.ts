'use server';

import { redirect } from 'next/navigation';
import { logout } from '@/lib/auth';
import { clearSessionCookie, requireUser, sessionToken } from '@/lib/session';
import { changeOwnPassword, UserError } from '@/lib/users';
import type { FormState } from '@/components/ActionForm';

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  if (fd.get('next') !== fd.get('confirm')) return { error: "New passwords don't match" };
  try {
    await changeOwnPassword(me.id, String(fd.get('current') ?? ''), String(fd.get('next') ?? ''));
    return { ok: 'Password changed' };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
}

export async function logoutAction(): Promise<void> {
  const token = await sessionToken();
  if (token) await logout(token);
  await clearSessionCookie();
  redirect('/login');
}
