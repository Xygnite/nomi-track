export type Mood = 'sleepy' | 'happy' | 'proud' | 'worried';

export function mascotMood(eaten: number, goal: number): Mood {
  if (eaten <= 0) return 'sleepy';
  const ratio = eaten / goal;
  if (ratio < 0.9) return 'happy';
  if (ratio <= 1.1) return 'proud';
  return 'worried';
}

export const MOOD_MESSAGES: Record<Mood, string> = {
  sleepy: 'Good morning! What did you eat? 🌱',
  happy: 'Nice going! Keep it up 🌱',
  proud: 'Right on target! So proud ✨',
  worried: 'A bit over today. Tomorrow is fresh 💧',
};
