import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';
import TimeZoneSync from '@/components/TimeZoneSync';
import NavLinks from '@/components/NavLinks';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user.set_up) redirect('/welcome'); // first login: the setup screen comes first
  const links = [
    { href: '/', label: 'Today' },
    { href: '/fasting', label: 'Fasting' },
    { href: '/weight', label: 'Weight' },
    { href: '/settings', label: 'Settings' },
    ...(user.role === 'admin' ? [{ href: '/admin', label: 'Admin' }] : []),
  ];
  return (
    <>
      <TimeZoneSync />
      <nav className="appnav" aria-label="Main">
        <div className="appnav-inner">
          <Link href="/" className="wordmark">Nutri Track</Link>
          <NavLinks links={links} className="navlinks" />
        </div>
      </nav>
      <main className="page">{children}</main>
    </>
  );
}
