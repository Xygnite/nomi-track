'use client';

import { useState } from 'react';
import ActionForm from '@/components/ActionForm';
import ProfileFields from '@/components/ProfileFields';
import type { Goals } from '@/lib/goals';
import { askAiForGoals, calculateGoals, parseGoalProfile, type ProfileDraft } from '@/lib/goal-profile';
import { setupAction } from './actions';

// `for` is the answers the AI was asked about: its goals only count while the answers stay the same.
type Ask =
  | { step: 'idle' }
  | { step: 'thinking' }
  | { step: 'done'; for: string; goals: Goals; reason: string }
  | { step: 'error'; message: string };

export default function SetupForm({ initial }: { initial: ProfileDraft }) {
  const [draft, setDraft] = useState(initial);
  const [ask, setAsk] = useState<Ask>({ step: 'idle' });
  const profile = parseGoalProfile(draft);
  const key = JSON.stringify(profile);
  const fromAi = ask.step === 'done' && ask.for === key ? ask : null;
  const goals = fromAi?.goals ?? (typeof profile === 'string' ? null : calculateGoals(profile));
  const thinking = ask.step === 'thinking';

  async function askAi() {
    if (typeof profile === 'string') return;
    setAsk({ step: 'thinking' });
    const res = await askAiForGoals(profile);
    setAsk('error' in res ? { step: 'error', message: res.error } : { step: 'done', for: key, ...res });
  }

  return (
    <ActionForm action={setupAction} submit="Save and start">
      <ProfileFields value={draft} onChange={setDraft} />
      <div className="well-box" aria-live="polite">
        {goals ? (
          <>
            <h2>{fromAi ? 'Your daily goals, from AI' : 'Your daily goals'}</h2>
            <dl className="facts">
              <div><dt>Calories</dt><dd>{goals.calories} kcal</dd></div>
              <div><dt>Protein</dt><dd>{goals.protein} g</dd></div>
              <div><dt>Carbs</dt><dd>{goals.carbs} g</dd></div>
              <div><dt>Fat</dt><dd>{goals.fat} g</dd></div>
              <div><dt>Water</dt><dd>{goals.water} ml</dd></div>
            </dl>
            {fromAi && (
              <>
                {fromAi.reason && <p className="small">{fromAi.reason}</p>}
                {(Object.keys(goals) as (keyof Goals)[]).map((k) => <input key={k} type="hidden" name={k} value={goals[k]} />)}
              </>
            )}
            <p className="muted small">A starting point, not medical advice. Change them any time in Settings.</p>
            {fromAi ? (
              <button type="button" className="btn btn-quiet btn-small" onClick={() => setAsk({ step: 'idle' })}>
                Use the standard formula instead
              </button>
            ) : (
              <button type="button" className="btn btn-quiet btn-small" onClick={askAi} disabled={thinking} aria-busy={thinking || undefined}>
                {thinking ? 'Nomi is asking the AI…' : 'Ask AI instead'}
              </button>
            )}
            {ask.step === 'error' && <p className="error" role="alert">{ask.message}</p>}
          </>
        ) : (
          <p className="muted small">Fill everything in and your daily goals show up here.</p>
        )}
      </div>
    </ActionForm>
  );
}
