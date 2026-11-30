export default function CalorieRing({ eaten, goal }: { eaten: number; goal: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = Math.min(eaten / goal, 1);
  const left = goal - eaten;
  const label = left >= 0 ? `${left.toLocaleString('en-US')} kcal left` : `${(-left).toLocaleString('en-US')} kcal over`;
  return (
    <svg width="160" height="160" viewBox="0 0 150 150" role="img" aria-label={`${eaten} of ${goal} kcal eaten, ${label}`}>
      <circle cx="75" cy="75" r={r} strokeWidth="14" fill="none" style={{ stroke: 'var(--soft)' }} />
      {eaten > 0 && <circle
        cx="75" cy="75" r={r} strokeWidth="14" fill="none" strokeLinecap="round"
        strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 75 75)"
        style={{ stroke: left >= 0 ? 'var(--primary)' : 'var(--danger)', transition: 'stroke-dasharray .4s' }}
      />}
      <text x="75" y="72" textAnchor="middle" fontSize="26" fontWeight="800" fill="currentColor">{eaten.toLocaleString('en-US')}</text>
      <text x="75" y="94" textAnchor="middle" fontSize="12" fontWeight="700" style={{ fill: 'var(--muted)' }}>{label}</text>
    </svg>
  );
}
