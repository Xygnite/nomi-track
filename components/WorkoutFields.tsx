'use client';

import { useState } from 'react';
import { estimateBurn, WORKOUT_KINDS, type WorkoutKind } from '@/lib/exercise';

/** Workout type, minutes and calories, with the estimate shown live as the calories placeholder. */
export default function WorkoutFields({ kg }: { kg: number }) {
  const [kind, setKind] = useState<WorkoutKind>('walk');
  const [minutes, setMinutes] = useState('');
  const mins = Number(minutes);
  const estimate = mins > 0 && mins <= 600 ? estimateBurn(kind, mins, kg) : null;
  return (
    <>
      <label className="field">
        Type
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value as WorkoutKind)}>
          {Object.entries(WORKOUT_KINDS).map(([id, k]) => (
            <option key={id} value={id}>{k.label}</option>
          ))}
        </select>
      </label>
      <div className="grid2">
        <label className="field">
          Minutes
          <input name="minutes" type="number" inputMode="numeric" min={1} max={600} value={minutes} onChange={(e) => setMinutes(e.target.value)} required />
        </label>
        <label className="field">
          kcal burned
          <input name="calories" type="number" inputMode="numeric" min={0} max={5000} placeholder={estimate !== null ? `≈ ${estimate}` : 'Blank = estimate'} />
        </label>
      </div>
    </>
  );
}
