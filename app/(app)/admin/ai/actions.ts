'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/session';
import { addProvider, isPreset, moveProvider, removeProvider, SettingsError } from '@/lib/ai-settings';
import { testAi } from '@/lib/ai';
import type { FormState } from '@/components/ActionForm';

const id = (fd: FormData) => Number(fd.get('id'));

export async function addProviderAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const preset = fd.get('preset');
  if (!isPreset(preset)) return { error: 'Pick an AI service' };
  try {
    await addProvider({ preset, model: String(fd.get('model') ?? ''), apiKey: String(fd.get('apiKey') ?? '') });
  } catch (e) {
    if (e instanceof SettingsError) return { error: e.message };
    throw e;
  }
  revalidatePath('/admin/ai');
  return { ok: 'Added' };
}

export async function moveProviderAction(fd: FormData): Promise<void> {
  await requireAdmin();
  await moveProvider(id(fd), fd.get('dir') === 'up' ? 'up' : 'down');
  revalidatePath('/admin/ai');
}

export async function removeProviderAction(fd: FormData): Promise<void> {
  await requireAdmin();
  await removeProvider(id(fd));
  revalidatePath('/admin/ai');
}

export async function testProviderAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const res = await testAi(id(fd));
  return res.ok ? { ok: res.message } : { error: res.message };
}
