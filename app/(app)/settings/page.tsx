import ActionForm from '@/components/ActionForm';
import ThemePicker from '@/components/ThemePicker';
import { requireUser } from '@/lib/session';
import { getGoals, type Goals } from '@/lib/goals';
import { getHeight } from '@/lib/body';
import { changePasswordAction, logoutAction, saveGoalsAction, saveHeightAction } from './actions';

const GOAL_FIELDS: [keyof Goals, string, number][] = [
  ['calories', 'Calories (kcal)', 10000],
  ['protein', 'Protein (g)', 1000],
  ['carbs', 'Carbs (g)', 1000],
  ['fat', 'Fat (g)', 1000],
  ['water', 'Water (ml)', 10000],
];

export default async function SettingsPage() {
  const me = await requireUser();
  const [goals, height] = await Promise.all([getGoals(me.id), getHeight(me.id)]);
  return (
    <>
      <h1>Settings</h1>
      <section className="card">
        <h2>Theme</h2>
        <ThemePicker current={me.theme} />
      </section>
      <section className="card">
        <h2>Daily goals</h2>
        <ActionForm action={saveGoalsAction} submit="Save goals">
          <div className="grid2">
            {GOAL_FIELDS.map(([name, label, max]) => (
              <label key={name} className="field">
                {label}
                <input name={name} type="number" inputMode="numeric" min={0} max={max} defaultValue={goals[name]} required />
              </label>
            ))}
          </div>
        </ActionForm>
      </section>
      <section className="card">
        <h2>Body</h2>
        <ActionForm action={saveHeightAction} className="row" submit="Save">
          <label className="field grow">
            Height (cm), for BMI
            <input name="height" type="number" inputMode="decimal" step="0.1" min={100} max={250} defaultValue={height ?? undefined} required />
          </label>
        </ActionForm>
      </section>
      <section className="card">
        <h2>Change password</h2>
        <ActionForm action={changePasswordAction} submit="Change password">
          <input type="hidden" name="username" value={me.username} autoComplete="username" />
          <label className="field">
            Current password
            <input name="current" type="password" autoComplete="current-password" required />
          </label>
          <label className="field">
            New password
            <input name="next" type="password" autoComplete="new-password" required />
          </label>
          <label className="field">
            New password again
            <input name="confirm" type="password" autoComplete="new-password" required />
          </label>
        </ActionForm>
      </section>
      <form action={logoutAction} className="card row">
        <span className="muted">Logged in as {me.username}</span>
        <button className="btn">Log out</button>
      </form>
    </>
  );
}
