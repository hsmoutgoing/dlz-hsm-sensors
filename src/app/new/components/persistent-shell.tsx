"use client";

import { usePathname } from "next/navigation";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import type { CmsSiteLocale } from "@/lib/cms/types";
import { newFreshPageData } from "@/lib/new-fresh/data";
import { resolveNewFreshChrome } from "@/lib/new-fresh/route-chrome";
import type { FooterData, HeaderData } from "@/lib/new-fresh/schema";
import styles from "../new-fresh.module.css";
import { NewFreshFooter } from "./footer";
import { NewFreshHeader } from "./header";

/**
 * Mounted once inside /new/layout.tsx so the Top Header (and its sliding
 * Sub-Nav indicator & Tier-2 title bar) NEVER unmount during /new/* route switches.
 * Hydrated from cms_p0 published Chrome + Theme tokens with static fallback.
 */
export function PersistentNewFreshChrome({
  children,
  routes,
  headerData,
  footerData,
  themeVars,
  locale = "en",
}: {
  children: ReactNode;
  routes: Record<string, string>;
  headerData?: HeaderData;
  footerData?: FooterData;
  themeVars?: CSSProperties;
  locale?: CmsSiteLocale;
}) {
  const pathname = usePathname() || "/new";
  const { subNav, breadcrumbs } = useMemo(
    () => resolveNewFreshChrome(pathname, locale, routes, headerData?.brandName),
    [pathname, locale, routes, headerData?.brandName],
  );

  return (
    <div
      className={styles.nfRoot}
      style={themeVars}
      lang={locale === "zh" ? "zh-CN" : locale}
      data-locale={locale}
    >
      <NewFreshHeader
        data={headerData ?? newFreshPageData.header}
        subNav={subNav}
        locale={locale}
      />
      {children}
      <NewFreshFooter
        locale={locale}
        data={footerData ?? newFreshPageData.footer}
        breadcrumbs={breadcrumbs}
      />
    </div>
  );
}
