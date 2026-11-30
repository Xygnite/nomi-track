import Link from 'next/link';
import Mascot from '@/components/Mascot';
import CalorieRing from '@/components/CalorieRing';
import MacroBar from '@/components/MacroBar';
import WaterTracker from '@/components/WaterTracker';
import { waterTotal } from '@/lib/water';
import { MEAL_LABELS } from '@/lib/meals';
import { requireUser } from '@/lib/session';
import { listFood, totals, MEALS } from '@/lib/food';
import { getGoals } from '@/lib/goals';
import { mascotMood, MOOD_MESSAGES } from '@/lib/mood';
import { addDays } from '@/lib/dates';
import { pageDate } from '@/lib/page-helpers';
import ActionForm from '@/components/ActionForm';
import WorkoutFields from '@/components/WorkoutFields';
import { listWorkouts } from '@/lib/workouts';
import { latestWeight } from '@/lib/body';
import { DEFAULT_KG, WORKOUT_KINDS } from '@/lib/exercise';
import { addWorkoutAction, deleteWorkoutAction } from './workout-actions';

const pretty = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

export default async function TodayPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const { date } = await pageDate(searchParams);
  const [entries, goals, water, workouts, kg] = await Promise.all([
    listFood(me.id, date),
    getGoals(me.id),
    waterTotal(me.id, date),
    listWorkouts(me.id, date),
    latestWeight(me.id),
  ]);
  const t = totals(entries);
  const burned = workouts.reduce((s, w) => s + w.calories, 0);
  const budget = goals.calories + burned; // calories burned are earned back
  const mood = mascotMood(t.calories, budget);

  return (
    <>
      <header className="row between datebar">
        <Link href={`/?date=${addDays(date, -1)}`} aria-label="Previous day">‹</Link>
        <h1>{pretty(date)}</h1>
        <Link href={`/?date=${addDays(date, 1)}`} aria-label="Next day">›</Link>
      </header>

      <div className="hero">
        <Mascot mood={mood} />
        <p className="bubble">{MOOD_MESSAGES[mood]}</p>
      </div>

      <section className="card">
        <div className="center">
          <CalorieRing eaten={t.calories} goal={budget} />
          {burned > 0 && <p className="muted small">Goal {goals.calories} + 🔥 {burned} burned</p>}
        </div>
        <MacroBar label="Protein" value={t.protein} goal={goals.protein} color="var(--protein)" />
        <MacroBar label="Carbs" value={t.carbs} goal={goals.carbs} color="var(--carbs)" />
        <MacroBar label="Fat" value={t.fat} goal={goals.fat} color="var(--fat)" />
      </section>

      <WaterTracker date={date} total={water} goal={goals.water} />

      <section className="card">
        <div className="row between">
          <h2>🔥 Workouts</h2>
          <span className="kcal">{burned ? `${burned} kcal` : ''}</span>
        </div>
        {workouts.map((w) => (
          <form key={w.id} action={deleteWorkoutAction} className="entry row between">
            <input type="hidden" name="id" value={w.id} />
            <span>{WORKOUT_KINDS[w.kind]?.label ?? w.kind} · {w.minutes} min</span>
            <span className="row">
              <span className="muted">{w.calories}</span>
              <button className="btn btn-small" aria-label={`Delete ${w.kind} workout`}>✕</button>
            </span>
          </form>
        ))}
        <ActionForm action={addWorkoutAction} submit="Add workout">
          <input type="hidden" name="date" value={date} />
          <WorkoutFields kg={kg ?? DEFAULT_KG} />
        </ActionForm>
      </section>

      {MEALS.map((meal) => {
        const items = entries.filter((e) => e.meal === meal);
        const kcal = items.reduce((s, e) => s + e.calories, 0);
        return (
          <section key={meal} className="card meal">
            <div className="row between">
              <h2>{MEAL_LABELS[meal]}</h2>
              <span className="kcal">{kcal ? `${kcal} kcal` : ''}</span>
            </div>
            {items.map((e) => (
              <Link key={e.id} href={`/food/${e.id}`} className="entry row between">
                <span>{e.name}</span>
                <span className="muted">{e.calories}</span>
              </Link>
            ))}
            <Link href={`/add?date=${date}&meal=${meal}`} className="add-link">+ Add</Link>
          </section>
        );
      })}

      <Link href={`/add?date=${date}`} className="fab" aria-label="Add food">+</Link>
    </>
  );
}
