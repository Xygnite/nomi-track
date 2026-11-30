import { pickDate } from './dates';
import { userTimeZone } from './session';
import type { Meal } from './food';
import { mealForHour } from '@/components/MealPicker';

/** The date a page is showing (from ?date=, else today in the user's time zone) and a sensible default meal. */
export async function pageDate(searchParams: Promise<Record<string, string | string[] | undefined>>) {
  const sp = await searchParams;
  const tz = await userTimeZone();
  const date = pickDate(sp.date, tz);
  let hour = new Date().getUTCHours();
  try {
    hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(new Date())) % 24;
  } catch {}
  const meal: Meal = ['breakfast', 'lunch', 'dinner', 'snack'].includes(String(sp.meal)) ? (sp.meal as Meal) : mealForHour(hour);
  return { date, meal, sp };
}
