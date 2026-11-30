'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Keeps the nt_tz cookie equal to the browser's time zone (e.g. after travelling), so "today" is right. */
export default function TimeZoneSync() {
  const router = useRouter();
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const current = document.cookie.match(/(?:^|; )nt_tz=([^;]*)/)?.[1];
    if (tz && decodeURIComponent(current ?? '') !== tz) {
      document.cookie = `nt_tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    }
  }, [router]);
  return null;
}
