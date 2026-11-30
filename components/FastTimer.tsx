'use client';

import { useEffect, useState } from 'react';

const H = 3600_000;
const pad = (n: number) => String(n).padStart(2, '0');
const hms = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

/** Live ring for the running fast. `serverNow` keeps the first render identical on server and client. */
export default function FastTimer({ startedAt, targetHours, serverNow }: { startedAt: string; targetHours: number; serverNow: number }) {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const elapsed = now - new Date(startedAt).getTime();
  const target = targetHours * H;
  const done = elapsed >= target;
  const r = 52;
  const c = 2 * Math.PI * r;
  const label = done ? 'Goal reached! 🎉' : `${hms(target - elapsed)} to go`;
  return (
    <svg width="180" height="180" viewBox="0 0 150 150" role="img" aria-label={`Fasting for ${hms(elapsed)} of ${targetHours} hours. ${label}`}>
      <circle cx="75" cy="75" r={r} strokeWidth="14" fill="none" style={{ stroke: 'var(--soft)' }} />
      <circle
        cx="75" cy="75" r={r} strokeWidth="14" fill="none" strokeLinecap="round"
        strokeDasharray={`${c * Math.min(elapsed / target, 1)} ${c}`} transform="rotate(-90 75 75)"
        style={{ stroke: done ? 'var(--ok)' : 'var(--primary)', transition: 'stroke-dasharray .4s' }}
      />
      <text x="75" y="72" textAnchor="middle" fontSize="19" fontWeight="800" fill="currentColor">{hms(elapsed)}</text>
      <text x="75" y="94" textAnchor="middle" fontSize="10" fontWeight="700" style={{ fill: 'var(--muted)' }}>{label}</text>
    </svg>
  );
}
