'use client';

import { useState } from 'react';

/**
 * A local date-time picker that submits the time as an ISO string, so the server
 * never has to guess the browser's time zone. `initialLocal` is "YYYY-MM-DDTHH:mm".
 */
export default function FastStartField({ initialLocal, initialIso }: { initialLocal: string; initialIso: string }) {
  const [iso, setIso] = useState(initialIso);
  return (
    <label className="field grow">
      Started at
      <input
        type="datetime-local"
        defaultValue={initialLocal}
        required
        onChange={(e) => {
          const d = new Date(e.target.value);
          setIso(Number.isNaN(d.getTime()) ? '' : d.toISOString());
        }}
      />
      <input type="hidden" name="start" value={iso} />
    </label>
  );
}
