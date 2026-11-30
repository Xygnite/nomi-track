'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/session';
import { deleteWeight, setWeight } from '@/lib/weight';
import type { FormState } from '@/components/ActionForm';

export async function saveWeightAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const raw = String(fd.get('kg') ?? '').replace(',', '.');
  try {
    await setWeight(me.id, String(fd.get('date')), raw ? Number(raw) : NaN);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath('/weight');
  return { ok: 'Saved!' };
}

export async function deleteWeightAction(fd: FormData): Promise<void> {
  const me = await requireUser();
  await deleteWeight(me.id, String(fd.get('date')));
  revalidatePath('/weight');
}
