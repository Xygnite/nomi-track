import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import Mascot from '@/components/Mascot';
import LoginForm from './LoginForm';

export default async function LoginPage() {
  if (await currentUser()) redirect('/');
  return (
    <main className="login">
      <div className="login-head">
        <Mascot mood="happy" size={120} />
        <h1>Nutri Track</h1>
        <p className="muted">Welcome back! Log in to see today.</p>
      </div>
      <div className="panel">
        <LoginForm />
      </div>
    </main>
  );
}
