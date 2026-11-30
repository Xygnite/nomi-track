'use client';

import { useActionState } from 'react';
import Mascot from './Mascot';
import { THEMES, type Theme } from '@/lib/themes';
import { saveThemeAction } from '@/app/(app)/settings/actions';

/** Theme cards, each previewed in its own colours. Picking one saves straight away. */
export default function ThemePicker({ current }: { current: Theme }) {
  const [state, action, pending] = useActionState(saveThemeAction, {});
  return (
    <form action={action} onChange={(e) => e.currentTarget.requestSubmit()}>
      <fieldset className="themes" disabled={pending}>
        <legend className="sr-only">Theme</legend>
        {THEMES.map((t) => (
          <label key={t.id} className="theme-card" data-theme={t.id}>
            <input type="radio" name="theme" value={t.id} aria-label={t.name} defaultChecked={t.id === current} />
            <span className="theme-preview">
              <Mascot mood="happy" size={44} />
              <span className="swatches" aria-hidden="true">
                <i style={{ background: 'var(--primary)' }} />
                <i style={{ background: 'var(--carbs)' }} />
                <i style={{ background: 'var(--fat)' }} />
                <i style={{ background: 'var(--water)' }} />
              </span>
              <span className="theme-name">{t.name}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <noscript><button type="submit" className="btn btn-primary">Save theme</button></noscript>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <p className="sr-only" role="status">{state.ok}</p>
    </form>
  );
}
