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

  const timer = fast ? (
    <section className="panel" aria-label="Current fast">
      <div className="center fast-ring">
        <FastTimer startedAt={fast.startedAt} targetHours={fast.targetHours} serverNow={now} />
      </div>
      <dl className="facts">
        <div><dt>Goal</dt><dd>{fast.targetHours} h</dd></div>
        <div><dt>Started</dt><dd>{fmt.when(fast.startedAt)}</dd></div>
        <div><dt>Ends</dt><dd>{fmt.when(new Date(new Date(fast.startedAt).getTime() + fast.targetHours * 3600_000).toISOString())}</dd></div>
      </dl>
      <ActionForm action={endFastAction} className="stack fast-end" submit="End fast" />
      <details className="disclosure">
        <summary>Forgot to tap Start? Change the start time</summary>
        <ActionForm action={moveFastStartAction} submit="Change start" quiet>
          <FastStartField initialLocal={fmt.local(fast.startedAt)} initialIso={fast.startedAt} />
        </ActionForm>
      </details>
    </section>
  ) : (
    <section className="panel" aria-label="Start a fast">
      <ActionForm action={startFastAction} submit="Start fast">
        <fieldset className="chips">
          <legend>Goal</legend>
          {TARGETS.map((h) => (
            <label key={h} className="chip">
              <input type="radio" name="target" value={h} defaultChecked={h === 16} />
              <span>{h} hours ({h}:{24 - h})</span>
            </label>
          ))}
        </fieldset>
      </ActionForm>
    </section>
  );

  return (
    <>
      <div className="screen-head"><h1>Fasting</h1></div>
      {history.length === 0 ? (
        <div className="narrow">{timer}</div>
      ) : (
        <div className="split">
          <div className="pinned">{timer}</div>
          <section className="panel" aria-labelledby="past-h">
            <h2 id="past-h">Past fasts</h2>
            <div>
              {history.map((f) => {
                const ms = new Date(f.endedAt!).getTime() - new Date(f.startedAt).getTime();
                const hit = ms >= f.targetHours * 3600_000;
                return (
                  <form key={f.id} action={deleteFastAction} className="entry">
                    <input type="hidden" name="id" value={f.id} />
                    <span className="entry-name">
                      {fmt.when(f.startedAt)}
                      <br />
                      <span className="muted small num">{duration(ms)} of {f.targetHours} h</span>
                    </span>
                    <span className="row">
                      {hit && <span className="hit">Goal met</span>}
                      <button type="submit" className="btn btn-small btn-icon btn-quiet" aria-label={`Delete fast from ${fmt.when(f.startedAt)}`}>✕</button>
                    </span>
                  </form>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
