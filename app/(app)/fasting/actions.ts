'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/session';
import { deleteFast, endFast, setFastStart, startFast } from '@/lib/fasting';
import type { FormState } from '@/components/ActionForm';

async function run(fn: (userId: number) => Promise<unknown>, ok?: string): Promise<FormState> {
  const me = await requireUser();
  try {
    await fn(me.id);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath('/fasting');
  return ok ? { ok } : {};
}

export async function startFastAction(_: FormState, fd: FormData): Promise<FormState> {
  return run((id) => startFast(id, Number(fd.get('target'))));
}

export async function endFastAction(): Promise<FormState> {
  return run((id) => endFast(id));
}

export async function moveFastStartAction(_: FormState, fd: FormData): Promise<FormState> {
  return run((id) => setFastStart(id, new Date(String(fd.get('start')))), 'Start time updated');
}

export async function deleteFastAction(fd: FormData): Promise<void> {
  const me = await requireUser();
  await deleteFast(me.id, Number(fd.get('id')));
  revalidatePath('/fasting');
}
