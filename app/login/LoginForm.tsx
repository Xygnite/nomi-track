'use client';

import { useActionState } from 'react';
import { loginAction } from './actions';

export default function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});

  return (
    <form
      action={(fd) => {
        fd.set('tz', Intl.DateTimeFormat().resolvedOptions().timeZone);
        return action(fd);
      }}
      className="stack"
    >
      <label className="field">
        Username
        <input name="username" key={state.username} defaultValue={state.username} autoComplete="username" autoCapitalize="none" required />
      </label>
      <label className="field">
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button type="submit" className="btn btn-primary" disabled={pending} aria-busy={pending || undefined}>
        {pending ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  );
}
