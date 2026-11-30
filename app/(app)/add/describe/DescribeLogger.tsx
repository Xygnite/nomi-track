'use client';

import Link from 'next/link';
import { useState } from 'react';
import ReviewList from '@/components/ReviewList';
import type { FoodGuess } from '@/lib/ai';
import type { Meal } from '@/lib/meals';

type State =
  | { step: 'ask' }
  | { step: 'thinking' }
  | { step: 'review'; items: FoodGuess[] }
  | { step: 'error'; message: string; setupLink?: boolean };

const MESSAGES: Record<number, string> = {
  409: "AI isn't set up yet. Ask an admin to add a key.",
  429: "Today's free AI limit is used up. Try later or enter it by hand.",
  401: 'Please log in again.',
};

export default function DescribeLogger({ date, meal, isAdmin }: { date: string; meal: Meal; isAdmin: boolean }) {
  const [state, setState] = useState<State>({ step: 'ask' });
  const [text, setText] = useState('');

  async function ask() {
    setState({ step: 'thinking' });
    try {
      const res = await fetch('/api/describe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState({ step: 'error', message: MESSAGES[res.status] ?? json.error ?? 'Something went wrong. Try again.', setupLink: res.status === 409 && isAdmin });
      } else if (!json.items?.length) {
        setState({ step: 'error', message: "Couldn't find any food in that. Try naming the dish and how much." });
      } else {
        setState({ step: 'review', items: json.items });
      }
    } catch {
      setState({ step: 'error', message: 'No connection. Try again.' });
    }
  }

  if (state.step === 'review') {
    return (
      <div className="stack">
        <ReviewList guesses={state.items} date={date} meal={meal} source="manual" />
        <button type="button" className="btn btn-quiet" onClick={() => setState({ step: 'ask' })}>Describe it again</button>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); ask(); }}>
      <label className="field">
        What did you eat?
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} required autoFocus
          placeholder="e.g. 2 eggs and a slice of toast" disabled={state.step === 'thinking'} />
      </label>
      <p className="muted small">Add amounts if you know them. Nomi guesses a usual portion for anything without one.</p>
      {state.step === 'thinking' && <p className="thinking" role="status">Nomi is working it out…</p>}
      {state.step === 'error' && (
        <>
          <p className="error" role="alert">{state.message}</p>
          {state.setupLink && <Link href="/admin/ai">Open AI setup</Link>}
        </>
      )}
      <button type="submit" className="btn btn-primary" disabled={state.step === 'thinking' || !text.trim()} aria-busy={state.step === 'thinking' || undefined}>
        Estimate
      </button>
      {state.step === 'error' && <Link href={`/add/manual?date=${date}&meal=${meal}`} className="add-link">Enter it by hand</Link>}
    </form>
  );
}
