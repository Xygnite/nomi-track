'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/session';
import { addWater, undoLastWater } from '@/lib/water';
import type { FormState } from '@/components/ActionForm';

export async function addWaterAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  try {
    await addWater(me.id, String(fd.get('date')), Number(fd.get('ml')));
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath('/');
  return {};
}

export async function undoWaterAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  await undoLastWater(me.id, String(fd.get('date')));
  revalidatePath('/');
  return {};
}
