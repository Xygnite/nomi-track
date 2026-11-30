import { test, expect } from 'vitest';
import { mascotMood } from '@/lib/mood';

test.each([
  [0, 2000, 'sleepy'], [1000, 2000, 'happy'], [1799, 2000, 'happy'],
  [1800, 2000, 'proud'], [2200, 2000, 'proud'], [2201, 2000, 'worried'],
] as const)('mascotMood(%i, %i) = %s', (eaten, goal, mood) => expect(mascotMood(eaten, goal)).toBe(mood));
