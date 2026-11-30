'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Goals } from '@/lib/goals';
import { ACTIVITY, AIMS } from '@/lib/goal-profile';

const FIELDS: [keyof Goals, string, number][] = [
  ['calories', 'Calories (kcal)', 10000],
  ['protein', 'Protein (g)', 1000],
  ['carbs', 'Carbs (g)', 1000],
  ['fat', 'Fat (g)', 1000],
  ['water', 'Water (ml)', 10000],
];

type Ask = { step: 'idle' } | { step: 'thinking' } | { step: 'done'; reason: string } | { step: 'error'; message: string };

/** The daily goal inputs, plus an AI suggestion that fills them in. Nothing is saved until the form is submitted. */
export default function GoalFields({ goals, hasBody }: { goals: Goals; hasBody: boolean }) {
  const [values, setValues] = useState<Record<keyof Goals, string>>(
    () => Object.fromEntries(FIELDS.map(([k]) => [k, String(goals[k])])) as Record<keyof Goals, string>,
  );
  const [answers, setAnswers] = useState({ age: '', sex: '', activity: 'light', aim: 'keep' });
  const [ask, setAsk] = useState<Ask>({ step: 'idle' });
  const set = (k: keyof typeof answers) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setAnswers({ ...answers, [k]: e.target.value });

  async function suggest() {
    setAsk({ step: 'thinking' });
    try {
      const res = await fetch('/api/suggest-goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...answers, age: Number(answers.age) }),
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
        {hasBody ? (
          <div className="stack">
            <p className="muted small">Uses your height and latest weight. A starting point, not medical advice.</p>
            <div className="grid2">
              <label className="field">
                Age
                <input type="number" inputMode="numeric" min={18} max={100} value={answers.age} onChange={set('age')} />
              </label>
              <label className="field">
                Sex
                <select value={answers.sex} onChange={set('sex')}>
                  <option value="" disabled>Pick one</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </label>
            </div>
            <label className="field">
              How active are you?
              <select value={answers.activity} onChange={set('activity')}>
                {Object.entries(ACTIVITY).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label className="field">
              Aim
              <select value={answers.aim} onChange={set('aim')}>
                {Object.entries(AIMS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <button type="button" className="btn btn-quiet" onClick={suggest}
              disabled={thinking || !answers.age || !answers.sex} aria-busy={thinking || undefined}>
              {thinking ? 'Nomi is working it out…' : 'Suggest my goals'}
            </button>
            {ask.step === 'error' && <p className="error" role="alert">{ask.message}</p>}
            {ask.step === 'done' && (
              <p className="ok" role="status">
                {ask.reason ? `${ask.reason} ` : ''}Filled in below, not saved yet: check them, then Save goals.
              </p>
            )}
          </div>
        ) : (
          <p className="muted small">
            Save your height below and <Link href="/weight">log a weight</Link> first, so the AI knows your BMI.
          </p>
        )}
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
