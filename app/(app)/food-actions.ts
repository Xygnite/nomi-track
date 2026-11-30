'use server';

import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { addFood, addFoods, deleteFood, parseFoodInput, updateFood, type FoodInput } from '@/lib/food';
import type { FormState } from '@/components/ActionForm';

export async function saveFoodAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const input = parseFoodInput(Object.fromEntries(fd));
  if (typeof input === 'string') return { error: input };
  const id = Number(fd.get('id'));
  if (id) {
    if (!(await updateFood(me.id, id, input))) return { error: 'That entry no longer exists' };
  } else {
    await addFood(me.id, input);
  }
  redirect(`/?date=${input.date}`);
}

export async function deleteFoodAction(fd: FormData): Promise<void> {
  const me = await requireUser();
  await deleteFood(me.id, Number(fd.get('id')));
  redirect(`/?date=${String(fd.get('date') ?? '')}`);
}

/** Saves several reviewed rows at once. Fields are named items.<i>.<field>; shared date, meal and source. */
export async function saveFoodsAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const rows = new Map<string, Record<string, unknown>>();
  for (const [key, value] of fd) {
    const m = /^items\.(\d+)\.(\w+)$/.exec(key);
    if (!m) continue;
    rows.set(m[1], { ...rows.get(m[1]), [m[2]]: value });
  }
  const shared = { date: fd.get('date'), meal: fd.get('meal'), source: fd.get('source') };
  const inputs: FoodInput[] = [];
  for (const row of rows.values()) {
    const input = parseFoodInput({ ...row, ...shared });
    if (typeof input === 'string') return { error: `${String(row.name || 'An item')}: ${input}` };
    inputs.push(input);
  }
  if (inputs.length === 0) return { error: 'Nothing to save' };
  await addFoods(me.id, inputs);
  redirect(`/?date=${inputs[0].date}`);
}
