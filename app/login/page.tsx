import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import LoginForm from './LoginForm';

export default async function LoginPage() {
  if (await currentUser()) redirect('/');
  return (
    <main className="page narrow">
      <div className="hero">
        <h1>Nutri Track</h1>
        <p className="muted">Welcome back! Log in to see today.</p>
      </div>
      <div className="card">
        <LoginForm />
      </div>
    </main>
  );
}
