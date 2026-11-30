import Link from 'next/link';
import { requireAdmin } from '@/lib/session';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <h1>Admin</h1>
      <nav className="pills" aria-label="Admin">
        <Link href="/admin">Accounts</Link>
        <Link href="/admin/ai">AI setup</Link>
      </nav>
      {children}
    </>
  );
}
