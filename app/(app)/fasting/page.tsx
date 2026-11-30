import ActionForm from '@/components/ActionForm';
import FastTimer from '@/components/FastTimer';
import FastStartField from '@/components/FastStartField';
import { requireUser, userTimeZone } from '@/lib/session';
import { currentFast, listFasts } from '@/lib/fasting';
import { getProfileDraft } from '@/lib/profile';
import { bmi } from '@/lib/body';
import { deleteFastAction, endFastAction, moveFastStartAction, startFastAction } from './actions';

// lib/fasting.ts accepts 12–24 h; longer fasts lack evidence and need supervision (reports/Fasting methods for weight change.md).
const TARGETS = [12, 13, 14, 16, 18, 20, 23, 24];
const targetLabel = (h: number) => (h < 24 ? `${h} hours (${h}:${24 - h})` : '1 day');
const DEFAULT_BY_AIM: Record<string, number> = { lose: 16, keep: 14, gain: 12 };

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
  const [fast, history, tz, profile] = await Promise.all([currentFast(userId), listFasts(userId), userTimeZone(), getProfileDraft(userId)]);
  const kg = Number(profile.kg);
  const cm = Number(profile.heightCm);
  const underweight = kg > 0 && cm > 0 && bmi(kg, cm) < 18.5;
  return { fast, history, fmt: formatters(tz), now: Date.now(), aim: profile.aim, underweight };
}

export default async function FastingPage() {
  const me = await requireUser();
  const { fast, history, fmt, now, aim, underweight } = await load(me.id);
  // Gain and underweight users are steered to wide windows: short ones cut intake (see report).
  const targets = underweight ? TARGETS.filter((h) => h <= 14) : TARGETS;
  const defaultTarget = underweight ? 12 : DEFAULT_BY_AIM[aim] ?? 14;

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
        <summary>When to stop</summary>
        <p className="muted small">
          End the fast and eat if you feel faint or dizzy and it doesn&apos;t pass, get shaky, sweaty or confused, have chest pain,
          keep vomiting, or show signs of dehydration. Ending early is always fine.
        </p>
      </details>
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
          {targets.map((h) => (
            <label key={h} className="chip">
              <input type="radio" name="target" value={h} defaultChecked={h === defaultTarget} />
              <span>{targetLabel(h)}</span>
            </label>
          ))}
        </fieldset>
        {underweight ? (
          <p className="muted small">Your BMI is under 18.5, so only shorter fasts are offered. If you&apos;re losing weight without trying, see a doctor.</p>
        ) : aim === 'gain' ? (
          <p className="muted small">Fasting tends to make people eat less, which works against gaining. A 12-hour overnight fast with 4 or 5 meals is the easier path.</p>
        ) : null}
        <p className="muted small">
          Fasting helps by making it easier to eat less, not by itself. Fasts over 16 hours have little research behind them.
          Ask a doctor first if you&apos;re pregnant or breastfeeding, take insulin or other diabetes medicine, or have had an eating disorder.
        </p>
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
