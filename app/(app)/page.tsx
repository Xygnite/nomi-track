import Link from 'next/link';
import Mascot from '@/components/Mascot';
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

const Chevron = ({ flip = false }: { flip?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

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
  const left = budget - t.calories;

  return (
    <>
      <header className="dayhead">
        <Link href={`/?date=${addDays(date, -1)}`} className="daystep" aria-label="Previous day"><Chevron flip /></Link>
        <h1>{pretty(date)}</h1>
        <Link href={`/?date=${addDays(date, 1)}`} className="daystep" aria-label="Next day"><Chevron /></Link>
        <Link href={`/add?date=${date}`} className="btn btn-primary add-food">Add food</Link>
      </header>

      <div className="split">
        <div className="col pinned">
          <section className="stage" aria-label="Calories">
            <p className="bubble">{MOOD_MESSAGES[mood]}</p>
            <Mascot mood={mood} size={192} fill={budget > 0 ? t.calories / budget : 0} />
            <p className="stage-figure">
              <strong>{Math.abs(left).toLocaleString('en-US')}</strong>
              <span>kcal {left >= 0 ? 'left' : 'over'}, {t.calories.toLocaleString('en-US')} of {budget.toLocaleString('en-US')} eaten</span>
            </p>
          </section>

          <section className="panel" aria-label="Macros">
            <MacroBar label="Protein" value={t.protein} goal={goals.protein} color="var(--protein)" />
            <MacroBar label="Carbs" value={t.carbs} goal={goals.carbs} color="var(--carbs)" />
            <MacroBar label="Fat" value={t.fat} goal={goals.fat} color="var(--fat)" />
            {burned > 0 && <p className="muted small burned">Goal {goals.calories} + {burned} burned</p>}
          </section>

          <WaterTracker date={date} total={water} goal={goals.water} />
        </div>

        <div className="col">
          <section className="panel" aria-labelledby="meals-h">
            <h2 id="meals-h">Meals</h2>
            {MEALS.map((meal) => {
              const items = entries.filter((e) => e.meal === meal);
              const kcal = items.reduce((s, e) => s + e.calories, 0);
              return (
                <div key={meal} className="meal">
                  <div className="section-head">
                    <h3>{MEAL_LABELS[meal]}</h3>
                    <span className="kcal">{kcal ? `${kcal} kcal` : ''}</span>
                  </div>
                  {items.length > 0 && (
                    <div>
                      {items.map((e) => (
                        <Link key={e.id} href={`/food/${e.id}`} className="entry">
                          <span className="entry-name">{e.name}</span>
                          <span className="muted num">{e.calories}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  <Link href={`/add?date=${date}&meal=${meal}`} className="add-link">
                    Add<span className="sr-only"> to {MEAL_LABELS[meal]}</span>
                  </Link>
                </div>
              );
            })}
          </section>

          <section className="panel" aria-labelledby="workouts-h">
            <div className="section-head">
              <h2 id="workouts-h">Workouts</h2>
              <span className="kcal">{burned ? `${burned} kcal` : ''}</span>
            </div>
            {workouts.length > 0 && (
              <div>
                {workouts.map((w) => (
                  <form key={w.id} action={deleteWorkoutAction} className="entry">
                    <input type="hidden" name="id" value={w.id} />
                    <span className="entry-name">
                      {WORKOUT_KINDS[w.kind]?.label ?? w.kind}
                      <span className="muted small"> {w.minutes} min</span>
                    </span>
                    <span className="row">
                      <span className="muted num">{w.calories}</span>
                      <button type="submit" className="btn btn-small btn-icon btn-quiet" aria-label={`Delete ${w.kind} workout`}>✕</button>
                    </span>
                  </form>
                ))}
              </div>
            )}
            <details className="disclosure">
              <summary>Log a workout</summary>
              <ActionForm action={addWorkoutAction} submit="Add workout">
                <input type="hidden" name="date" value={date} />
                <WorkoutFields kg={kg ?? DEFAULT_KG} />
              </ActionForm>
            </details>
          </section>
        </div>
      </div>

      <Link href={`/add?date=${date}`} className="fab" aria-label="Add food">+</Link>
    </>
  );
}
