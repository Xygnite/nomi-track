'use server';

import { redirect } from 'next/navigation';
import { requireUser, userTimeZone } from '@/lib/session';
import { todayIn } from '@/lib/dates';
import { parseGoalProfile } from '@/lib/goal-profile';
import { parseGoals } from '@/lib/goals';
import { completeSetup, skipSetup } from '@/lib/profile';
import type { FormState } from '@/components/ActionForm';

export async function setupAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const profile = parseGoalProfile(Object.fromEntries(fd));
  if (typeof profile === 'string') return { error: profile };
  // Goals are only sent when the person chose the AI's; otherwise the formula's are used.
  const goals = fd.has('calories') ? parseGoals(Object.fromEntries(fd)) : undefined;
  if (typeof goals === 'string') return { error: goals };
  await completeSetup(me.id, profile, todayIn(await userTimeZone()), goals);
  redirect('/');
}

export async function skipSetupAction(): Promise<void> {
  const me = await requireUser();
  await skipSetup(me.id);
  redirect('/');
}
