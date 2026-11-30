'use server';

import { redirect } from 'next/navigation';
import { logout } from '@/lib/auth';
import { clearSessionCookie, requireUser, sessionToken } from '@/lib/session';
import { revalidatePath } from 'next/cache';
import { changeOwnPassword, setTheme, UserError } from '@/lib/users';
import { parseGoals, saveGoals } from '@/lib/goals';
import { setHeight } from '@/lib/body';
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

export async function saveGoalsAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const goals = parseGoals(Object.fromEntries(fd));
  if (typeof goals === 'string') return { error: goals };
  await saveGoals(me.id, goals);
  revalidatePath('/settings'); // the form remounts after a save and reads the goals again
  revalidatePath('/');
  return { ok: 'Goals saved' };
}

export async function saveHeightAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const raw = String(fd.get('height') ?? '').replace(',', '.');
  try {
    await setHeight(me.id, raw ? Number(raw) : NaN);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath('/weight');
  return { ok: 'Height saved' };
}

export async function saveThemeAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  try {
    await setTheme(me.id, String(fd.get('theme') ?? ''));
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
  revalidatePath('/', 'layout');
  return { ok: 'Theme saved' };
}

export async function logoutAction(): Promise<void> {
  const token = await sessionToken();
  if (token) await logout(token);
  await clearSessionCookie();
  redirect('/login');
}
