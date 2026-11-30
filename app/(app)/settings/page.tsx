import ActionForm from '@/components/ActionForm';
import { requireUser } from '@/lib/session';
import { changePasswordAction, logoutAction } from './actions';

export default async function SettingsPage() {
  const me = await requireUser();
  return (
    <>
      <h1>Settings</h1>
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
