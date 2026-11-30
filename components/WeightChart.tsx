export default function WeightChart({ points }: { points: { date: string; kg: number }[] }) {
  if (points.length === 0) return <p className="muted center">Add your first weight to see a chart 📈</p>;
  const W = 320, H = 160, PAD = 24;
  const kgs = points.map((p) => p.kg);
  const min = Math.min(...kgs), max = Math.max(...kgs);
  const span = max - min || 1;
  const t0 = Date.parse(points[0].date), t1 = Date.parse(points[points.length - 1].date);
  const x = (d: string) => (t1 === t0 ? W / 2 : PAD + ((Date.parse(d) - t0) / (t1 - t0)) * (W - 2 * PAD));
  const y = (kg: number) => (max === min ? H / 2 : PAD + (1 - (kg - min) / span) * (H - 2 * PAD));
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ');
  const first = points[0].kg, last = points[points.length - 1].kg;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
      aria-label={`Weight from ${first} kg to ${last} kg, lowest ${min} kg, highest ${max} kg`}>
      <path d={path} fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--primary)' }} />
      {points.map((p) => (
        <circle key={p.date} cx={x(p.date)} cy={y(p.kg)} r="4.5" style={{ fill: 'var(--card)', stroke: 'var(--primary)' }} strokeWidth="3" />
      ))}
      <text x="4" y={y(max) + 4} fontSize="11" style={{ fill: 'var(--muted)' }}>{max}</text>
      {max !== min && <text x="4" y={y(min) + 4} fontSize="11" style={{ fill: 'var(--muted)' }}>{min}</text>}
    </svg>
  );
}
