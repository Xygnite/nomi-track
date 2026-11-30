'use client';

import Link from 'next/link';
import { useActionState, useCallback, useState } from 'react';
import BarcodeScanner from '@/components/BarcodeScanner';
import MealPicker from '@/components/MealPicker';
import { saveFoodsAction } from '../../food-actions';
import { nutritionFor, type Product } from '@/lib/off';
import type { Meal } from '@/lib/meals';

type State =
  | { step: 'scan' }
  | { step: 'looking'; code: string }
  | { step: 'found'; product: Product }
  | { step: 'missing'; code: string; message: string };

export default function BarcodeLogger({ date, meal }: { date: string; meal: Meal }) {
  const [state, setState] = useState<State>({ step: 'scan' });
  const [typed, setTyped] = useState('');
  const q = `date=${date}&meal=${meal}`;

  const lookup = useCallback(async (code: string) => {
    setState({ step: 'looking', code });
    try {
      const res = await fetch(`/api/barcode/${encodeURIComponent(code)}`);
      const json = await res.json().catch(() => ({}));
      if (res.ok) setState({ step: 'found', product: json });
      else setState({ step: 'missing', code, message: res.status === 404 ? `We couldn't find ${code}.` : json.error ?? 'Something went wrong.' });
    } catch {
      setState({ step: 'missing', code, message: 'No connection. Try again.' });
    }
  }, []);

  if (state.step === 'found') return <Amount product={state.product} date={date} meal={meal} onBack={() => setState({ step: 'scan' })} />;

  return (
    <div className="stack">
      {state.step === 'scan' && <BarcodeScanner onCode={lookup} />}
      {state.step === 'looking' && <p className="thinking" role="status">Looking up {state.code}… 🔍</p>}
      {state.step === 'missing' && (
        <>
          <p className="error" role="alert">{state.message}</p>
          <Link className="btn" href={`/add/photo?${q}&mode=label`}>📸 Photo of the label</Link>
          <Link className="btn" href={`/add/manual?${q}`}>✏️ Enter by hand</Link>
          <button type="button" className="btn" onClick={() => setState({ step: 'scan' })}>Scan again</button>
        </>
      )}
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (/^\d{8,14}$/.test(typed)) lookup(typed); }}>
        <label className="field grow">
          Or type the barcode number
          <input value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))} inputMode="numeric" pattern="\d{8,14}" placeholder="8–14 digits" />
        </label>
        <button className="btn">Look up</button>
      </form>
    </div>
  );
}

function Amount({ product, date, meal, onBack }: { product: Product; date: string; meal: Meal; onBack: () => void }) {
  const [grams, setGrams] = useState(product.servingGrams ?? 100);
  const [state, action, pending] = useActionState(saveFoodsAction, {});
  const n = nutritionFor(product.per100g, grams || 0);
  return (
    <form action={action} className="stack">
      <h2>{product.name}</h2>
      <p className="muted small">Per 100 g: {product.per100g.calories} kcal · P {product.per100g.protein} · C {product.per100g.carbs} · F {product.per100g.fat}</p>
      <label className="field">
        How much did you eat? (g)
        <input type="number" inputMode="decimal" min={1} max={5000} step="any" value={grams || ''} onChange={(e) => setGrams(Number(e.target.value))} required />
      </label>
      {product.servingGrams && (
        <div className="row wrap">
          {[0.5, 1, 2].map((s) => (
            <button key={s} type="button" className="btn btn-small" onClick={() => setGrams(Math.round(product.servingGrams! * s * 10) / 10)}>
              {s} serving{s === 1 ? '' : 's'} ({Math.round(product.servingGrams! * s)} g)
            </button>
          ))}
        </div>
      )}
      <p className="total"><strong>{n.calories} kcal</strong> · P {n.protein} g · C {n.carbs} g · F {n.fat} g</p>
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="source" value="barcode" />
      <input type="hidden" name="items.0.name" value={`${product.name} (${grams} g)`.slice(0, 100)} />
      <input type="hidden" name="items.0.calories" value={n.calories} />
      <input type="hidden" name="items.0.protein" value={n.protein} />
      <input type="hidden" name="items.0.carbs" value={n.carbs} />
      <input type="hidden" name="items.0.fat" value={n.fat} />
      <MealPicker value={meal} />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending || !grams}>{pending ? 'Saving…' : 'Save'}</button>
      <button type="button" className="btn" onClick={onBack}>Scan something else</button>
    </form>
  );
}
