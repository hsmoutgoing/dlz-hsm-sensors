'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export function PublicSiteChrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  return path === '/admin' || path.startsWith('/admin/') ? null : children;
}
