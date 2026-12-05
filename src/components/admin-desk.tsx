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
];

export function AdminDesk({ signedIn, children }: { signedIn: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const tx = useTranslations();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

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
