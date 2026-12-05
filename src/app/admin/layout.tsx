import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { AdminDesk } from "@/components/admin-desk";
import { I18nProvider } from '@/lib/i18n/client';
import { i18nForLocale } from '@/lib/i18n/server';
import adminMessages from '@/lib/i18n/messages/admin.zh.json';
import { adminCookie, isAdminConfigured, isValidSession } from "@/lib/inquiries/admin-auth";

export const metadata: Metadata = {
  title: '管理工作台',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Navigation only. Every protected page/action checks its own request.
  const signedIn = isAdminConfigured() && isValidSession((await cookies()).get(adminCookie.name)?.value);
  return <I18nProvider locale="zh" messages={{ ...i18nForLocale('zh').messages, ...adminMessages }}>
    <AntdRegistry><AdminDesk signedIn={signedIn}>{children}</AdminDesk></AntdRegistry>
  </I18nProvider>;
}
