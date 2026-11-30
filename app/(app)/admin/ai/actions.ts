'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/session';
import { isPreset, saveAiSettings } from '@/lib/ai-settings';
import { testAi } from '@/lib/ai';
import type { FormState } from '@/components/ActionForm';

export async function saveAiAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const preset = fd.get('preset');
  if (!isPreset(preset)) return { error: 'Pick an AI service' };
  await saveAiSettings({ preset, model: String(fd.get('model') ?? ''), apiKey: String(fd.get('apiKey') ?? '') });
  revalidatePath('/admin/ai');
  return { ok: 'Saved' };
}

export async function testAiAction(): Promise<FormState> {
  await requireAdmin();
  const res = await testAi();
  return res.ok ? { ok: res.message } : { error: res.message };
}
