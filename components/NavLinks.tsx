'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const under = (path: string, href: string) => href === '/' || path === href || path.startsWith(`${href}/`);

/** Links with aria-current on the one whose href is the longest match for the current path. */
export default function NavLinks({ links, className }: { links: { href: string; label: string }[]; className?: string }) {
  const path = usePathname();
  const current = links.filter((l) => under(path, l.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <div className={className}>
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={l.href === current ? 'page' : undefined}>{l.label}</Link>
      ))}
    </div>
  );
}
