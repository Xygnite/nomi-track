'use client';

import { ACTIVITY, AIMS, type ProfileDraft } from '@/lib/goal-profile';

/** Height, weight, age, sex, activity and aim: what goals are worked out from. */
export default function ProfileFields({ value, onChange }: { value: ProfileDraft; onChange: (v: ProfileDraft) => void }) {
  const set = (k: keyof ProfileDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onChange({ ...value, [k]: e.target.value });
  return (
    <>
      <div className="grid2">
        <label className="field">
          Height (cm)
          <input name="heightCm" type="number" inputMode="decimal" step="0.1" min={100} max={250} value={value.heightCm} onChange={set('heightCm')} />
        </label>
        <label className="field">
          Weight (kg)
          <input name="kg" type="number" inputMode="decimal" step="0.1" min={20} max={400} value={value.kg} onChange={set('kg')} />
        </label>
        <label className="field">
          Age
          <input name="age" type="number" inputMode="numeric" min={18} max={100} value={value.age} onChange={set('age')} />
        </label>
        <label className="field">
          Sex
          <select name="sex" value={value.sex} onChange={set('sex')}>
            <option value="" disabled>Pick one</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </label>
      </div>
      <label className="field">
        How active are you?
        <select name="activity" value={value.activity} onChange={set('activity')}>
          {Object.entries(ACTIVITY).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label className="field">
        Aim
        <select name="aim" value={value.aim} onChange={set('aim')}>
          {Object.entries(AIMS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
    </>
  );
}
