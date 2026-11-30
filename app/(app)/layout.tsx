import Link from 'next/link';
import { requireUser } from '@/lib/session';
import TimeZoneSync from '@/components/TimeZoneSync';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <TimeZoneSync />
      <main className="page">{children}</main>
      <nav className="tabbar" aria-label="Main">
        <Link href="/">Today</Link>
        <Link href="/fasting">Fasting</Link>
        <Link href="/weight">Weight</Link>
        <Link href="/settings">Settings</Link>
        {user.role === 'admin' && <Link href="/admin">Admin</Link>}
      </nav>
    </>
  );
}
