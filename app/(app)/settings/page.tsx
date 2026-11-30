import ActionForm from '@/components/ActionForm';
import ThemePicker from '@/components/ThemePicker';
import { requireUser } from '@/lib/session';
import { getGoals } from '@/lib/goals';
import { getHeight } from '@/lib/body';
import { getProfileDraft } from '@/lib/profile';
import GoalFields from '@/components/GoalFields';
import { changePasswordAction, logoutAction, saveGoalsAction, saveHeightAction } from './actions';

export default async function SettingsPage() {
  const me = await requireUser();
  const [goals, height, profile] = await Promise.all([getGoals(me.id), getHeight(me.id), getProfileDraft(me.id)]);
  return (
    <>
      <div className="screen-head"><h1>Settings</h1></div>
      <div className="settings">
        <section className="panel span-all" aria-labelledby="theme-h">
          <h2 id="theme-h">Theme</h2>
          <ThemePicker current={me.theme} />
        </section>
        <div className="col">
          <section className="panel" aria-labelledby="goals-h">
            <h2 id="goals-h">Daily goals</h2>
            <ActionForm action={saveGoalsAction} submit="Save goals">
              <GoalFields goals={goals} profile={profile} />
            </ActionForm>
          </section>
          <section className="panel" aria-labelledby="body-h">
            <h2 id="body-h">Body</h2>
            <ActionForm action={saveHeightAction} className="row bottom" submit="Save" quiet>
              <label className="field grow">
                Height (cm), for BMI
                <input name="height" type="number" inputMode="decimal" step="0.1" min={100} max={250} defaultValue={height ?? undefined} required />
              </label>
            </ActionForm>
          </section>
        </div>
        <div className="col">
          <section className="panel" aria-labelledby="password-h">
            <h2 id="password-h">Change password</h2>
            <ActionForm action={changePasswordAction} submit="Change password" quiet>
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
          <form action={logoutAction} className="panel row between wrap">
            <span className="muted">Logged in as {me.username}</span>
            <button type="submit" className="btn btn-quiet">Log out</button>
          </form>
        </div>
      </div>
    </>
  );
}
