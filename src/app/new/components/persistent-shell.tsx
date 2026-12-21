"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, type CSSProperties, type ReactNode } from "react";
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
  const router = useRouter();

  // If visitor arrives via ?lang=zh or ?lang=en directly, persist cookie so persistent Chrome & all subpages align immediately
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qLang = params.get("lang")?.toLowerCase();
    if ((qLang === "zh" || qLang === "en") && qLang !== locale) {
      fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: qLang }),
      })
        .then((res) => {
          if (res.ok) router.refresh();
        })
        .catch(() => undefined);
    }
  }, [locale, router]);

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
        data={footerData ?? newFreshPageData.footer}
        breadcrumbs={breadcrumbs}
      />
    </div>
  );
}
