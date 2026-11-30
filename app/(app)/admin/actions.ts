'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/session';
import { createUser, resetPassword, setEnabled, setRole, UserError } from '@/lib/users';
import type { FormState } from '@/components/ActionForm';

async function run(fn: () => Promise<string>): Promise<FormState> {
  try {
    const ok = await fn();
    revalidatePath('/admin');
    return { ok };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
}

const role = (v: FormDataEntryValue | null) => (v === 'admin' ? 'admin' : 'user');
const id = (fd: FormData) => Number(fd.get('userId'));

export async function createUserAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  return run(async () => {
    const u = await createUser(String(fd.get('username') ?? ''), String(fd.get('password') ?? ''), role(fd.get('role')));
    return `Created ${u.username}`;
  });
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  return run(async () => {
    await resetPassword(id(fd), String(fd.get('password') ?? ''));
    return 'Password changed';
  });
}

export async function toggleEnabledAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  return run(async () => {
    await setEnabled(me.id, id(fd), fd.get('enabled') === 'true');
    return 'Saved';
  });
}

export async function toggleRoleAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  return run(async () => {
    await setRole(me.id, id(fd), role(fd.get('role')));
    return 'Saved';
  });
}
