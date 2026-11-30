import { query } from './db';

const round1 = (n: number) => Math.round(n * 10) / 10;

export function bmi(kg: number, heightCm: number): number {
  return round1(kg / (heightCm / 100) ** 2);
}

/** WHO adult bands. */
export function bmiCategory(value: number): string {
  if (value < 18.5) return 'Underweight';
  if (value < 25) return 'Healthy';
  if (value < 30) return 'Overweight';
  return 'Obese';
}

export async function getHeight(userId: number): Promise<number | null> {
  const [r] = await query<{ height_cm: number | null }>('select height_cm from users where id = $1', [userId]);
  return r?.height_cm ?? null;
}

export async function setHeight(userId: number, cm: number): Promise<void> {
  if (!Number.isFinite(cm) || cm < 100 || cm > 250) throw new Error('Enter a height between 100 and 250 cm');
  await query('update users set height_cm = $2 where id = $1', [userId, round1(cm)]);
}

export async function latestWeight(userId: number): Promise<number | null> {
  const [r] = await query<{ kg: number }>(
    'select kg from weight_entries where user_id = $1 order by date desc limit 1',
    [userId],
  );
  return r?.kg ?? null;
}
