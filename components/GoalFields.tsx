'use client';

import { useState } from 'react';
import type { Goals } from '@/lib/goals';
import { parseGoalProfile, type ProfileDraft } from '@/lib/goal-profile';
import ProfileFields from './ProfileFields';

const FIELDS: [keyof Goals, string, number][] = [
  ['calories', 'Calories (kcal)', 10000],
  ['protein', 'Protein (g)', 1000],
  ['carbs', 'Carbs (g)', 1000],
  ['fat', 'Fat (g)', 1000],
  ['water', 'Water (ml)', 10000],
];

type Ask = { step: 'idle' } | { step: 'thinking' } | { step: 'done'; reason: string } | { step: 'error'; message: string };

/** The daily goal inputs, plus an AI suggestion that fills them in. Nothing is saved until the form is submitted. */
export default function GoalFields({ goals, profile: initial }: { goals: Goals; profile: ProfileDraft }) {
  const [values, setValues] = useState<Record<keyof Goals, string>>(
    () => Object.fromEntries(FIELDS.map(([k]) => [k, String(goals[k])])) as Record<keyof Goals, string>,
  );
  const [profile, setProfile] = useState(initial);
  const [ask, setAsk] = useState<Ask>({ step: 'idle' });

  async function suggest() {
    const p = parseGoalProfile(profile);
    if (typeof p === 'string') {
      setAsk({ step: 'error', message: p });
      return;
    }
    setAsk({ step: 'thinking' });
    try {
      const res = await fetch('/api/suggest-goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAsk({ step: 'error', message: res.status === 409 ? "AI isn't set up yet. Ask an admin to add a key." : json.error ?? 'Something went wrong. Try again.' });
        return;
      }
      setValues(Object.fromEntries(FIELDS.map(([k]) => [k, String(json.goals[k])])) as Record<keyof Goals, string>);
      setAsk({ step: 'done', reason: json.reason });
    } catch {
      setAsk({ step: 'error', message: 'No connection. Try again.' });
    }
  }

  const thinking = ask.step === 'thinking';
  return (
    <>
      <details className="disclosure">
        <summary>Suggest goals with AI</summary>
        <div className="stack">
          <p className="muted small">A starting point, not medical advice.</p>
          <ProfileFields value={profile} onChange={setProfile} />
          <button type="button" className="btn btn-quiet" onClick={suggest} disabled={thinking} aria-busy={thinking || undefined}>
            {thinking ? 'Nomi is working it out…' : 'Suggest my goals'}
          </button>
          {ask.step === 'error' && <p className="error" role="alert">{ask.message}</p>}
          {ask.step === 'done' && (
            <p className="ok" role="status">
              {ask.reason ? `${ask.reason} ` : ''}Filled in below, not saved yet: check them, then Save goals.
            </p>
          )}
        </div>
      </details>
      <div className="grid2">
        {FIELDS.map(([name, label, max]) => (
          <label key={name} className="field">
            {label}
            <input name={name} type="number" inputMode="numeric" min={0} max={max} required
              value={values[name]} onChange={(e) => setValues({ ...values, [name]: e.target.value })} />
          </label>
        ))}
      </div>
    </>
  );
}
