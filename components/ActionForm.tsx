'use client';

import { useActionState } from 'react';

export type FormState = { error?: string; ok?: string };
type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

/** A form bound to a server action that shows the action's error or success message. */
export default function ActionForm({
  action,
  children,
  className = 'stack',
  submit,
  confirm,
}: {
  action: Action;
  children?: React.ReactNode;
  className?: string;
  submit: string;
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? 'Saving…' : submit}
      </button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.ok && <p className="ok" role="status">{state.ok}</p>}
    </form>
  );
}
