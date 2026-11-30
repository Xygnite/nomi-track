'use client';

import { startTransition, useActionState } from 'react';

export type FormState = { error?: string; ok?: string };
type Action = (prev: FormState, fd: FormData) => Promise<FormState>;
type State = FormState & { saves?: number };

/**
 * A form bound to a server action that shows the action's error or success message.
 * Fields keep what was typed when the action returns an error, and clear after a success.
 */
export default function ActionForm({
  action,
  children,
  className = 'stack',
  submit,
  confirm,
  quiet = false,
}: {
  action: Action;
  children?: React.ReactNode;
  className?: string;
  submit: string;
  confirm?: string;
  /** A secondary button, for screens whose one filled button is elsewhere. */
  quiet?: boolean;
}) {
  const [state, formAction, pending] = useActionState(async (prev: State, fd: FormData): Promise<State> => {
    const res = await action(prev, fd);
    return { ...res, saves: (prev.saves ?? 0) + (res.ok ? 1 : 0) };
  }, {});
  return (
    // Submitting through onSubmit skips React's automatic reset (which also wipes fields on errors);
    // the key remounts the form after each success instead.
    <form
      key={state.saves ?? 0}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      {children}
      <button type="submit" className={quiet ? 'btn btn-quiet' : 'btn btn-primary'} disabled={pending} aria-busy={pending || undefined}>
        {pending ? 'Saving…' : submit}
      </button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.ok && <p className="ok" role="status">{state.ok}</p>}
    </form>
  );
}
