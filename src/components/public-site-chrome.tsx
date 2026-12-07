'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export function PublicSiteChrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  if (
    path === '/admin' ||
    path.startsWith('/admin/') ||
    path === '/new' ||
    path.startsWith('/new/') ||
    path === '/new' ||
    path.startsWith('/new/')
  ) {
    return null;
  }
  return children;
}
