'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/session';
import { addWorkout, deleteWorkout } from '@/lib/workouts';
import type { FormState } from '@/components/ActionForm';

export async function addWorkoutAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const kcal = String(fd.get('calories') ?? '').trim();
  try {
    await addWorkout(me.id, {
      date: String(fd.get('date')),
      kind: String(fd.get('kind')),
      minutes: Number(fd.get('minutes')),
      calories: kcal === '' ? null : Number(kcal),
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath('/');
  return { ok: 'Added' };
}

export async function deleteWorkoutAction(fd: FormData): Promise<void> {
  const me = await requireUser();
  await deleteWorkout(me.id, Number(fd.get('id')));
  revalidatePath('/');
}
