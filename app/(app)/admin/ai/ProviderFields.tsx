'use client';

import { useState } from 'react';

type Option = { id: string; name: string; defaultModel: string };

/** Controlled so the chosen service survives React's form reset after an error. */
export default function ProviderFields({ options }: { options: Option[] }) {
  const [preset, setPreset] = useState(options[0].id);
  const chosen = options.find((o) => o.id === preset)!;
  return (
    <>
      <label className="field">
        AI service
        <select name="preset" value={preset} onChange={(e) => setPreset(e.target.value)}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
      </label>
      <label className="field">
        Model
        <input
          name="model"
          autoCapitalize="none"
          spellCheck={false}
          required={!chosen.defaultModel}
          placeholder={chosen.defaultModel ? `Blank = ${chosen.defaultModel}` : 'Required: a model that accepts images'}
        />
      </label>
    </>
  );
}
