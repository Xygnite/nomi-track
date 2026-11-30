import { requireAdmin } from '@/lib/session';
import NavLinks from '@/components/NavLinks';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <div className="screen-head"><h1>Admin</h1></div>
      <nav aria-label="Admin">
        <NavLinks className="pills" links={[{ href: '/admin', label: 'Accounts' }, { href: '/admin/ai', label: 'AI setup' }]} />
      </nav>
      {children}
    </>
  );
}
