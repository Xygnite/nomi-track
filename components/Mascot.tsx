import type { Mood } from '@/lib/mood';

const ink = { fill: 'var(--mascot-ink)' };
const shine = { fill: 'var(--mascot-shine)' };
const line = { style: { stroke: 'var(--mascot-ink)' }, strokeWidth: 3, fill: 'none', strokeLinecap: 'round' } as const;

/** Nomi, the app's mascot. Colours come from the --mascot-* CSS variables. */
export default function Mascot({ mood, size = 96 }: { mood: Mood; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Nomi the mascot looks ${mood}`}>
      <path d="M60 22 q-2 -12 10 -16 q2 12 -10 16z" style={{ fill: 'var(--mascot-leaf)' }} />
      <ellipse cx="60" cy="66" rx="44" ry="40" style={{ fill: 'var(--mascot-body)' }} />
      <ellipse cx="60" cy="100" rx="30" ry="5" style={{ fill: 'var(--mascot-shadow)' }} />
      <ellipse cx="34" cy="64" rx="7" ry="4.5" opacity=".6" style={{ fill: 'var(--mascot-cheek)' }} />
      <ellipse cx="86" cy="64" rx="7" ry="4.5" opacity=".6" style={{ fill: 'var(--mascot-cheek)' }} />
      {mood === 'sleepy' && (
        <>
          <path d="M38 52 q6 4 12 0 M70 52 q6 4 12 0" {...line} />
          <ellipse cx="60" cy="68" rx="4" ry="3" style={ink} />
          <text x="88" y="30" fontSize="14" fontWeight="800" style={ink}>z</text>
        </>
      )}
      {mood === 'happy' && (
        <>
          <circle cx="44" cy="52" r="5" style={ink} />
          <circle cx="76" cy="52" r="5" style={ink} />
          <circle cx="46" cy="50" r="1.6" style={shine} />
          <circle cx="78" cy="50" r="1.6" style={shine} />
          <path d="M52 64 q8 8 16 0" {...line} />
        </>
      )}
      {mood === 'proud' && (
        <>
          <path d="M38 54 q6 -7 12 0 M70 54 q6 -7 12 0" {...line} />
          <path d="M50 63 q10 12 20 0 z" style={ink} />
          <path d="M95 22 l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -5 -4 6 -1z" style={{ fill: 'var(--accent)' }} />
        </>
      )}
      {mood === 'worried' && (
        <>
          <circle cx="44" cy="54" r="5" style={ink} />
          <circle cx="76" cy="54" r="5" style={ink} />
          <path d="M36 44 l12 -4 M84 44 l-12 -4" {...line} />
          <path d="M52 70 q8 -7 16 0" {...line} />
          <path d="M92 40 q4 8 0 10 q-4 -2 0 -10z" style={{ fill: 'var(--water)' }} />
        </>
      )}
    </svg>
  );
}
