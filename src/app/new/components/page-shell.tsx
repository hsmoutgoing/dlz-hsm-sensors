import type { ReactNode } from "react";
import type { BreadcrumbItem } from "./footer";
import type { HeaderSubNavConfig } from "./header";

/**
 * Pass-through wrapper: Header & Footer now live persistently in /new/layout.tsx
 * via PersistentNewFreshChrome so cross-page transitions never unmount the Top Bar.
 */
export function NewFreshShell({
  children,
}: {
  children: ReactNode;
  subNav?: HeaderSubNavConfig;
  breadcrumbs?: readonly BreadcrumbItem[];
}) {
  return <>{children}</>;
}
