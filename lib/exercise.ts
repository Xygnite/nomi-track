// No database imports: the workout form (a client component) uses this for its live estimate.

/** MET values from the Compendium of Physical Activities (moderate effort). */
export const WORKOUT_KINDS = {
  walk: { label: '🚶 Walk', met: 3.5 },
  run: { label: '🏃 Run', met: 9.8 },
  cycle: { label: '🚴 Cycle', met: 7.5 },
  swim: { label: '🏊 Swim', met: 7 },
  strength: { label: '🏋️ Strength', met: 5 },
  yoga: { label: '🧘 Yoga', met: 2.5 },
  other: { label: '✨ Other', met: 4 },
} as const;
export type WorkoutKind = keyof typeof WORKOUT_KINDS;
export const isWorkoutKind = (k: unknown): k is WorkoutKind => typeof k === 'string' && k in WORKOUT_KINDS;

/** Used when the user has never logged a weight. */
export const DEFAULT_KG = 70;

/** kcal burned = MET × body weight (kg) × hours. */
export function estimateBurn(kind: WorkoutKind, minutes: number, kg: number): number {
  return Math.round((WORKOUT_KINDS[kind].met * kg * minutes) / 60);
}
