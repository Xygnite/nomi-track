'use client';

import Link from 'next/link';
import { useState } from 'react';
import ReviewList from '@/components/ReviewList';
import { resizeImage } from '@/lib/resize-image';
import type { FoodGuess } from '@/lib/ai';
import type { Meal } from '@/lib/meals';

type State =
  | { step: 'pick' }
  | { step: 'thinking'; preview: string }
  | { step: 'review'; preview: string; items: FoodGuess[] }
  | { step: 'error'; preview?: string; message: string; setupLink?: boolean };

const MESSAGES: Record<number, string> = {
  409: "AI isn't set up yet. Ask an admin to add a key.",
  429: "Today's free AI limit is used up. Try later or enter it by hand.",
  401: 'Please log in again.',
};

export default function PhotoLogger({ date, meal, mode, isAdmin }: { date: string; meal: Meal; mode: 'meal' | 'label'; isAdmin: boolean }) {
  const [state, setState] = useState<State>({ step: 'pick' });
  const manual = `/add/manual?date=${date}&meal=${meal}`;

  async function onFile(file: File | undefined) {
    if (!file) return;
    let preview: string;
    try {
      preview = await resizeImage(file);
    } catch {
      setState({ step: 'error', message: "Couldn't open that photo. Try another one." });
      return;
    }
    setState({ step: 'thinking', preview });
    try {
      const res = await fetch('/api/photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: preview, mode }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState({ step: 'error', preview, message: MESSAGES[res.status] ?? json.error ?? 'Something went wrong. Try again.', setupLink: res.status === 409 && isAdmin });
      } else if (!json.items?.length) {
        setState({ step: 'error', preview, message: "Couldn't recognise food. Try another photo or enter it by hand." });
      } else {
        setState({ step: 'review', preview, items: json.items });
      }
    } catch {
      setState({ step: 'error', preview, message: 'No connection. Try again.' });
    }
  }

  const picker = (
    <div className="row wrap">
      <label className="btn btn-primary">
        Take photo
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
      <label className="btn btn-quiet">
        Choose photo
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
    </div>
  );

  return (
    <div className="stack">
      {'preview' in state && state.preview && <img src={state.preview} alt="Your photo" className="preview" />}
      {state.step === 'pick' && (
        <>
          <p className="muted">{mode === 'label' ? 'Take a clear photo of the nutrition label.' : 'Take a photo of your plate from above.'}</p>
          {picker}
        </>
      )}
      {state.step === 'thinking' && <p className="thinking" role="status">Nomi is looking at your food…</p>}
      {state.step === 'review' && <ReviewList guesses={state.items} date={date} meal={meal} source="photo" />}
      {state.step === 'error' && (
        <>
          <p className="error" role="alert">{state.message}</p>
          {state.setupLink && <Link href="/admin/ai">Open AI setup</Link>}
          {picker}
          <Link href={manual} className="add-link">Enter it by hand</Link>
        </>
      )}
    </div>
  );
}
