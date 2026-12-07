"use client";

import { Alert, Button, ConfigProvider } from "antd";
import zhCN from 'antd/locale/zh_CN';
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "@/lib/i18n/client";
import styles from "@/app/admin/desk.module.css";

const links = [
  { href: "/admin/inquiries", name: "Inquiries" },
  { href: "/admin/catalogue", name: "Product catalogue" },
  { href: "/admin/cms", name: "官网内容 CMS" },
];

export function AdminDesk({ signedIn, children }: { signedIn: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const tx = useTranslations();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // Full-bleed live preview iframe for /admin/cms split-screen composer
  if (pathname?.startsWith("/admin/cms/preview")) {
    return <>{children}</>;
  }

  // Full-width workbench shell for /admin/cms (keeps AntD theme provider)
  if (pathname?.startsWith("/admin/cms")) {
    return (
      <ConfigProvider
        locale={zhCN}
        theme={{
          token: {
            colorPrimary: "#0062ff",
            colorPrimaryHover: "#0051d4",
            colorPrimaryActive: "#0042b0",
            colorText: "#111827",
            colorTextSecondary: "#5b6472",
            colorTextTertiary: "#8590a2",
            colorBgContainer: "#ffffff",
            colorBgLayout: "#f7f8fa",
            colorBgElevated: "#ffffff",
            colorBorder: "#e4e7ec",
            colorBorderSecondary: "#eef0f4",
            borderRadius: 10,
            borderRadiusLG: 14,
            borderRadiusSM: 8,
            controlHeight: 38,
            controlHeightSM: 32,
            fontSize: 14,
            lineHeight: 1.55,
            fontFamily:
              'var(--font-cms-sans), var(--font-work-sans), "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif',
          },
          components: {
            Button: {
              primaryShadow: "none",
              defaultShadow: "none",
              dangerShadow: "none",
              borderRadius: 10,
              borderRadiusSM: 8,
              fontWeight: 500,
              paddingInline: 14,
              paddingInlineSM: 11,
            },
            Input: {
              borderRadius: 10,
              borderRadiusSM: 8,
              activeShadow: "0 0 0 3px rgba(0, 98, 255, 0.12)",
              hoverBorderColor: "#b8c2d1",
              paddingInline: 12,
              paddingBlock: 7,
            },
            Select: {
              borderRadius: 10,
              borderRadiusSM: 8,
            },
            Segmented: {
              trackBg: "#f0f2f6",
              itemSelectedBg: "#ffffff",
              itemColor: "#5b6472",
              itemSelectedColor: "#111827",
              borderRadius: 10,
              borderRadiusSM: 8,
            },
            Modal: {
              borderRadiusLG: 16,
              paddingContentHorizontalLG: 28,
            },
            Drawer: {
              paddingLG: 24,
            },
            Table: {
              headerBg: "#f9fafb",
              headerColor: "#5b6472",
              borderColor: "#eef0f4",
              cellPaddingBlockSM: 10,
            },
          },
        }}
      >
        <div lang="zh-CN" data-admin-desk>
          {children}
        </div>
      </ConfigProvider>
    );
  }

  async function signOut() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/admin/session", { method: "DELETE" });
      if (!response.ok) throw new Error();
      window.location.replace("/admin");
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return <ConfigProvider locale={zhCN} theme={{ token: {
    colorPrimary: "#155783", colorText: "#182e3d", colorTextSecondary: "#506473",
    colorBorder: "#b5c5ce", borderRadius: 4, controlHeight: 38,
    fontFamily: "var(--font-work-sans), system-ui, sans-serif",
  } }}>
    <div className={styles.desk} lang="zh-CN" data-admin-desk>
      <a href="#admin-main" className="skip-link">跳至正文</a>
      <div className={styles.inner}>
      <div className={styles.topline}>
        <span className={styles.deskName}>{tx("HSM workbench")}</span>
        {signedIn && !pathname.startsWith('/admin/catalogue') && <>
          <nav aria-label={tx("Admin navigation")} className={styles.nav}>{links.map(({ href, name }) =>
            <Link key={href} href={href} prefetch={false} aria-current={pathname === href ? "page" : undefined}>{tx(name)}</Link>)}</nav>
          <Button size="small" loading={busy} onClick={signOut}>{tx("Sign out")}</Button>
        </>}
      </div>
      {failed && <Alert showIcon type="error" title={tx("Could not sign out. Check your connection and try again.")} />}
      <div id="admin-main" tabIndex={-1}>{children}</div>
    </div></div>
  </ConfigProvider>;
}
