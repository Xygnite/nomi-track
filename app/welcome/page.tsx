import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getProfileDraft } from '@/lib/profile';
import Mascot from '@/components/Mascot';
import SetupForm from './SetupForm';
import { skipSetupAction } from './actions';

export default async function WelcomePage() {
  const me = await requireUser();
  if (me.set_up) redirect('/');
  const profile = await getProfileDraft(me.id);
  return (
    <main className="page narrow">
      <div className="login-head">
        <Mascot mood="happy" size={120} />
        <h1>Hi {me.username}, let&apos;s set you up</h1>
        <p className="muted">A few things about you, so Nomi can work out what to aim for each day.</p>
      </div>
      <div className="panel">
        <SetupForm initial={profile} />
      </div>
      <form action={skipSetupAction} className="center skip">
        <button type="submit" className="btn btn-quiet">Skip for now</button>
      </form>
    </main>
  );
}
