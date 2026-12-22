import type { Metadata } from "next";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { AdminDesk } from "@/components/admin-desk";
import { I18nProvider } from '@/lib/i18n/client';
import { i18nForLocale } from '@/lib/i18n/server';
import adminMessages from '@/lib/i18n/messages/admin.zh.json';
import { getCatalogueActor } from '@/lib/catalogue-access/session';

export const metadata: Metadata = {
  title: '管理工作台',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await getCatalogueActor();
  return <I18nProvider locale="zh" messages={{ ...i18nForLocale('zh').messages, ...adminMessages }}>
    <AntdRegistry><AdminDesk role={actor?.role}>{children}</AdminDesk></AntdRegistry>
  </I18nProvider>;
}
