import ActionForm from '@/components/ActionForm';
import { requireAdmin } from '@/lib/session';
import { listUsers } from '@/lib/users';
import { createUserAction, resetPasswordAction, toggleEnabledAction, toggleRoleAction } from './actions';

export default async function AccountsPage() {
  const me = await requireAdmin();
  const users = await listUsers();
  return (
    <div className="split wide-first">
      <section className="panel" aria-labelledby="accounts-h">
        <h2 id="accounts-h">Accounts</h2>
        {users.map((u) => (
          <div key={u.id} className="user-row">
            <div className="row">
              <strong>{u.username}</strong>
              <span className="tag">{u.role}</span>
              {!u.enabled && <span className="tag tag-off">disabled</span>}
              {u.id === me.id && <span className="muted">(you)</span>}
            </div>
            <ActionForm action={resetPasswordAction} className="row" submit="Set password" quiet>
              <input type="hidden" name="userId" value={u.id} />
              <input name="password" type="password" placeholder="New password" autoComplete="new-password" aria-label={`New password for ${u.username}`} required />
            </ActionForm>
            {u.id !== me.id && (
              <div className="row wrap">
                <ActionForm action={toggleEnabledAction} className="row" submit={u.enabled ? 'Disable' : 'Enable'} quiet
                  confirm={u.enabled ? `Disable ${u.username}? They will be logged out.` : undefined}>
                  <input type="hidden" name="userId" value={u.id} />
                  <input type="hidden" name="enabled" value={String(!u.enabled)} />
                </ActionForm>
                <ActionForm action={toggleRoleAction} className="row" submit={u.role === 'admin' ? 'Make user' : 'Make admin'} quiet>
                  <input type="hidden" name="userId" value={u.id} />
                  <input type="hidden" name="role" value={u.role === 'admin' ? 'user' : 'admin'} />
                </ActionForm>
              </div>
            )}
          </div>
        ))}
      </section>

      <section className="panel" aria-labelledby="new-account-h">
        <h2 id="new-account-h">Add an account</h2>
        <ActionForm action={createUserAction} submit="Create account">
          <label className="field">
            Username
            <input name="username" autoCapitalize="none" required />
          </label>
          <label className="field">
            Temporary password
            <input name="password" type="password" autoComplete="new-password" required />
          </label>
          <label className="field">
            Role
            <select name="role" defaultValue="user">
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </label>
        </ActionForm>
      </section>
    </div>
  );
}
