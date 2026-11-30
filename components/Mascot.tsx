import type { Mood } from '@/lib/mood';

const ink = { fill: 'var(--mascot-ink)' };
const shine = { fill: 'var(--mascot-shine)' };
const line = { style: { stroke: 'var(--mascot-ink)' }, strokeWidth: 3, fill: 'none', strokeLinecap: 'round' } as const;

// Nomi's body: an ellipse centred at (60, 66), 44 by 40.
const CX = 60, CY = 66, RX = 44, RY = 40;

/** Where the food line crosses the body. `level` is 0 (empty) to 1 (full). */
function foodLine(level: number) {
  const y = CY + RY - 2 * RY * level;
  const half = RX * Math.sqrt(Math.max(0, 1 - ((y - CY) / RY) ** 2));
  return { y, left: CX - half, right: CX + half };
}

/**
 * Nomi, the app's mascot. Colours come from the --mascot-* CSS variables.
 * With `fill`, Nomi is the day's gauge: pale when empty, filling up in their own colour as food is logged.
 */
export default function Mascot({ mood, size = 96, fill }: { mood: Mood; size?: number; fill?: number }) {
  const gauge = fill !== undefined;
  const level = gauge ? Math.min(1, Math.max(0, fill)) : 1;
  const { y, left, right } = foodLine(level);
  const label = gauge ? `Nomi looks ${mood} and is ${Math.round(Math.min(fill, 9.99) * 100)}% full` : `Nomi the mascot looks ${mood}`;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={label}>
      <ellipse cx="60" cy="104" rx="32" ry="5" style={{ fill: 'var(--mascot-shadow)' }} />
      <path d="M60 24 q-2 -12 10 -16 q2 12 -10 16z" strokeWidth="2.5" strokeLinejoin="round" style={{ fill: 'var(--mascot-leaf)', stroke: 'var(--mascot-ink)' }} />
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} style={{ fill: gauge ? 'var(--mascot-empty)' : 'var(--mascot-body)' }} />
      {gauge && level > 0 && level < 1 && <path d={`M${left} ${y} A${RX} ${RY} 0 ${y < CY ? 1 : 0} 0 ${right} ${y} Z`} style={{ fill: 'var(--mascot-body)' }} />}
      {gauge && level >= 1 && <ellipse cx={CX} cy={CY} rx={RX} ry={RY} style={{ fill: 'var(--mascot-body)' }} />}
      {gauge && level > 0.04 && level < 0.96 && (
        <path d={`M${left + 3} ${y} H${right - 3}`} strokeWidth="2" strokeDasharray="5 5" style={{ stroke: 'var(--mascot-shine)' }} opacity=".8" />
      )}
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" strokeWidth="2.5" style={{ stroke: 'var(--mascot-ink)' }} />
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
          <path d="M95 22 l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -5 -4 6 -1z" strokeWidth="2" strokeLinejoin="round" style={{ fill: 'var(--accent)', stroke: 'var(--mascot-ink)' }} />
        </>
      )}
      {mood === 'worried' && (
        <>
          <circle cx="44" cy="54" r="5" style={ink} />
          <circle cx="76" cy="54" r="5" style={ink} />
          <path d="M36 44 l12 -4 M84 44 l-12 -4" {...line} />
          <path d="M52 70 q8 -7 16 0" {...line} />
          <path d="M92 40 q4 8 0 10 q-4 -2 0 -10z" strokeWidth="2" style={{ fill: 'var(--water)', stroke: 'var(--mascot-ink)' }} />
        </>
      )}
    </svg>
  );
}
