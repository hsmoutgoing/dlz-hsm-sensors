"use client";

import { App, Button, ConfigProvider, Drawer, Layout, Menu, Space, Tag, Typography } from "antd";
import zhCN from "antd/locale/zh_CN";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { signOutCatalogueAction } from "@/app/admin/catalogue/account/actions";
import { BoxIcon, ChevronDownIcon, DiffIcon, GlobeIcon, HomeIcon, ImageIcon, NewsIcon } from "@/app/admin/cms/components/cms-icons";
import type { CatalogueRole } from "@/lib/catalogue/types";
import styles from "@/app/admin/desk.module.css";
import { AdminWorkspace, useAdminLeave } from "./admin-workspace";

const navigation = [
  { href: "/admin", label: "工作台", icon: HomeIcon },
  { href: "/admin/catalogue", label: "产品库", icon: BoxIcon },
  { href: "/admin/cms", label: "网站内容", icon: GlobeIcon },
  { href: "/admin/cms?tab=media", label: "媒体库", icon: ImageIcon },
  { href: "/admin/review", label: "审核中心", icon: DiffIcon, adminOnly: true },
  { href: "/admin/inquiries", label: "客户询盘", icon: NewsIcon, adminOnly: true },
];

export function AdminDesk({ role, children }: { role?: CatalogueRole; children: React.ReactNode }) {
  const pathname = usePathname();
  const preview = pathname.includes("/preview");
  const account = pathname === "/admin/catalogue/account";
  const cms = pathname === "/admin/cms";
  return <ConfigProvider locale={zhCN} button={{ autoInsertSpace: false }} theme={{ token: {
    colorPrimary: "#125bc5", colorText: "#182435", colorTextSecondary: "#586779",
    colorBgLayout: "#f5f7fa", colorBorder: "#d5dce5", colorBorderSecondary: "#e6eaf0", borderRadius: 8, controlHeight: 36,
    fontFamily: 'var(--font-work-sans), "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
  }, components: {
    Button: { defaultShadow: 'none', primaryShadow: 'none' },
    Table: { headerBg: '#f6f8fa', headerColor: '#536276', headerSplitColor: 'transparent', rowHoverBg: '#f6f9fc' },
    Menu: { horizontalItemSelectedColor: '#125bc5', activeBarHeight: 3 },
  } }}>
    <App>
      <AdminWorkspace assistant={Boolean(role && !account && !preview)} publisher={role === "publisher"}>
        {preview ? children : <DeskFrame role={role} account={account} pathname={pathname} cms={cms}>{children}</DeskFrame>}
      </AdminWorkspace>
    </App>
  </ConfigProvider>;
}

function DeskFrame({ children, role, account, pathname, cms }: { children: React.ReactNode; role?: CatalogueRole; account: boolean; pathname: string; cms: boolean }) {
  const confirmLeave = useAdminLeave();
  const searchParams = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const signedIn = Boolean(role && !account);
  const active = cms && searchParams.get("tab") === "media" ? "/admin/cms?tab=media" : pathname;
  const visible = navigation.filter(item => !item.adminOnly || role === "publisher");
  const items = visible.map(({ href, label, icon: Icon }) => ({
    key: href,
    icon: <Icon />,
    label: <Link href={href} prefetch={false} onNavigate={event => {
      if (!confirmLeave()) event.preventDefault();
      else setMenuOpen(false);
    }} aria-current={active === href ? "page" : undefined}>{label}</Link>,
  }));
  return <Layout className={styles.adminFrame} lang="zh-CN" data-admin-desk>
    <a href="#admin-main" className="skip-link">跳至正文</a>
    <Layout.Header className={styles.adminHeader}>
      <Link href="/admin" onNavigate={event => { if (!confirmLeave()) event.preventDefault(); }} className={styles.deskName}>
        <Image src="/brand/logo.png" alt="HSM Sensor" width={42} height={34} unoptimized />
        <Typography.Text strong>管理后台</Typography.Text>
      </Link>
      {signedIn && <nav className={styles.desktopNav} aria-label="管理后台导航">
        <Menu mode="horizontal" selectedKeys={[active]} items={items} />
      </nav>}
      {signedIn && <Space size={8} className={styles.adminAccount}>
        <Tag variant="filled">{role === "publisher" ? "管理员" : "内容编辑"}</Tag>
        <form action={signOutCatalogueAction} onSubmit={event => { if (!confirmLeave()) event.preventDefault(); }}><Button type="text" size="small" htmlType="submit">退出登录</Button></form>
      </Space>}
    </Layout.Header>
    {signedIn && <div className={styles.mobileNav}>
      <Button block icon={<ChevronDownIcon />} aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
        后台导航 · {visible.find(item => item.href === active)?.label ?? "工作台"}
      </Button>
      <Drawer title="管理后台导航" placement="left" size="min(320px, 90vw)" open={menuOpen} onClose={() => setMenuOpen(false)} destroyOnHidden>
        <nav aria-label="管理后台导航"><Menu mode="inline" selectedKeys={[active]} items={items} /></nav>
      </Drawer>
    </div>}
    <Layout.Content key={pathname === '/admin/review' ? pathname + searchParams.toString() : pathname}
      id="admin-main" tabIndex={-1} className={cms ? styles.adminMain : styles.adminContent}>{children}</Layout.Content>
  </Layout>;
}
