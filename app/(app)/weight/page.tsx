import Link from 'next/link';
import ActionForm from '@/components/ActionForm';
import WeightChart from '@/components/WeightChart';
import { requireUser } from '@/lib/session';
import { listWeights } from '@/lib/weight';
import { bmi, bmiCategory, getHeight, latestWeight } from '@/lib/body';
import { addDays } from '@/lib/dates';
import { pageDate } from '@/lib/page-helpers';
import { deleteWeightAction, saveWeightAction } from './actions';

export default async function WeightPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const { date: today, sp } = await pageDate(searchParams);
  const days = sp.range === '90' ? 90 : 30;
  const [points, height, kg] = await Promise.all([listWeights(me.id, addDays(today, -days)), getHeight(me.id), latestWeight(me.id)]);
  const myBmi = height && kg ? bmi(kg, height) : null;
  const todays = points.find((p) => p.date === today);

  return (
    <>
      <div className="screen-head"><h1>Weight</h1></div>
      <div className="split">
        <div className="col pinned">
          <section className="panel" aria-label="Today's weight">
            <ActionForm action={saveWeightAction} className="row bottom" submit={todays ? 'Update' : 'Save'}>
              <input type="hidden" name="date" value={today} />
              <label className="field grow">
                Today&apos;s weight (kg)
                <input name="kg" type="number" inputMode="decimal" step="0.1" min={20} max={400} defaultValue={todays?.kg} required />
              </label>
            </ActionForm>
          </section>
          <section className="panel" aria-label="BMI">
            {myBmi !== null ? (
              <div className="stack">
                <div className="stat">
                  <span className="stat-figure">{myBmi}</span>
                  <span className="stat-label">BMI, {bmiCategory(myBmi)}</span>
                </div>
                <span className="muted small num">{kg} kg at {height} cm</span>
              </div>
            ) : (
              <p className="muted">
                {height ? 'Log a weight to see your BMI.' : <>Add your <Link href="/settings">height in Settings</Link> to see your BMI.</>}
              </p>
            )}
          </section>
        </div>
        <section className="panel" aria-label="Weight over time">
          <nav aria-label="Chart range" className="pills">
            <Link href="/weight" aria-current={days === 30 ? 'page' : undefined}>30 days</Link>
            <Link href="/weight?range=90" aria-current={days === 90 ? 'page' : undefined}>90 days</Link>
          </nav>
          <WeightChart points={points} />
          {points.length > 0 && (
            <div className="weight-log">
              {[...points].reverse().map((p) => (
                <form key={p.date} action={deleteWeightAction} className="entry">
                  <input type="hidden" name="date" value={p.date} />
                  <span className="num">{p.date}</span>
                  <span className="row">
                    <strong className="num">{p.kg} kg</strong>
                    <button type="submit" className="btn btn-small btn-icon btn-quiet" aria-label={`Delete weight for ${p.date}`}>✕</button>
                  </span>
                </form>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
