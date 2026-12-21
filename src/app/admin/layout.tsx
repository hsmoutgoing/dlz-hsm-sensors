import type { Metadata } from "next";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { AdminDesk } from "@/components/admin-desk";
import { I18nProvider } from '@/lib/i18n/client';
import { i18nForLocale } from '@/lib/i18n/server';
import adminMessages from '@/lib/i18n/messages/admin.zh.json';

export const metadata: Metadata = {
  title: '管理工作台',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale="zh" messages={{ ...i18nForLocale('zh').messages, ...adminMessages }}>
    <AntdRegistry><AdminDesk>{children}</AdminDesk></AntdRegistry>
  </I18nProvider>;
}
