import ActionForm from '@/components/ActionForm';
import FastTimer from '@/components/FastTimer';
import FastStartField from '@/components/FastStartField';
import { requireUser, userTimeZone } from '@/lib/session';
import { currentFast, listFasts } from '@/lib/fasting';
import { deleteFastAction, endFastAction, moveFastStartAction, startFastAction } from './actions';

const TARGETS = [14, 16, 18, 20];

function formatters(timeZone: string) {
  const safe = (o: Intl.DateTimeFormatOptions, locale = 'en-GB') => {
    try {
      return new Intl.DateTimeFormat(locale, { ...o, timeZone });
    } catch {
      return new Intl.DateTimeFormat(locale, { ...o, timeZone: 'UTC' });
    }
  };
  const when = safe({ weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  // sv-SE prints "2026-11-30 20:05", which is one character away from datetime-local's format.
  const local = safe({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }, 'sv-SE');
  return { when: (iso: string) => when.format(new Date(iso)), local: (iso: string) => local.format(new Date(iso)).replace(' ', 'T') };
}

const duration = (ms: number) => `${Math.floor(ms / 3600_000)} h ${Math.floor((ms % 3600_000) / 60_000)} m`;

async function load(userId: number) {
  const [fast, history, tz] = await Promise.all([currentFast(userId), listFasts(userId), userTimeZone()]);
  return { fast, history, fmt: formatters(tz), now: Date.now() };
}

export default async function FastingPage() {
  const me = await requireUser();
  const { fast, history, fmt, now } = await load(me.id);

  return (
    <>
      <h1>⏳ Fasting</h1>
      {fast ? (
        <section className="card stack">
          <div className="center">
            <FastTimer startedAt={fast.startedAt} targetHours={fast.targetHours} serverNow={now} />
            <p className="muted small">
              {fast.targetHours} h goal · started {fmt.when(fast.startedAt)} · ends{' '}
              {fmt.when(new Date(new Date(fast.startedAt).getTime() + fast.targetHours * 3600_000).toISOString())}
            </p>
          </div>
          <ActionForm action={endFastAction} className="center" submit="End fast" />
          <details>
            <summary className="muted small">Forgot to tap Start? Change the start time</summary>
            <ActionForm action={moveFastStartAction} submit="Change start">
              <FastStartField initialLocal={fmt.local(fast.startedAt)} initialIso={fast.startedAt} />
            </ActionForm>
          </details>
        </section>
      ) : (
        <section className="card">
          <ActionForm action={startFastAction} className="row" submit="Start fast">
            <label className="field grow">
              Goal
              <select name="target" defaultValue={16}>
                {TARGETS.map((h) => (
                  <option key={h} value={h}>{h} hours ({h}:{24 - h})</option>
                ))}
              </select>
            </label>
          </ActionForm>
        </section>
      )}

      {history.length > 0 && (
        <section className="card">
          <h2>Past fasts</h2>
          {history.map((f) => {
            const ms = new Date(f.endedAt!).getTime() - new Date(f.startedAt).getTime();
            const hit = ms >= f.targetHours * 3600_000;
            return (
              <form key={f.id} action={deleteFastAction} className="entry row between">
                <input type="hidden" name="id" value={f.id} />
                <span>
                  {fmt.when(f.startedAt)}
                  <br />
                  <span className="muted small">{duration(ms)} of {f.targetHours} h {hit ? '✅' : '—'}</span>
                </span>
                <button className="btn btn-small" aria-label={`Delete fast from ${fmt.when(f.startedAt)}`}>✕</button>
              </form>
            );
          })}
        </section>
      )}
    </>
  );
}
