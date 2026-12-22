import type { Metadata } from 'next';
import { Alert } from 'antd';
import { redirect } from 'next/navigation';
import { AdminList } from '@/components/admin-list';
import { AdminHeading } from '@/components/admin-ui';
import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { getInquiryStore } from '@/lib/inquiries/store';

export const metadata: Metadata = { title: '询盘管理' };
export const dynamic = 'force-dynamic';

export default async function AdminInquiriesPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const actor = await getCatalogueActor();
  if (!actor) redirect('/admin/catalogue/account?next=inquiries');
  if (actor.role !== 'publisher') redirect('/admin/catalogue');

  const store = getInquiryStore();
  if (store.name === 'unavailable') return <><AdminHeading title="客户询盘" /><Alert type="warning" showIcon title="询盘数据库未配置"
    description="请联系管理员配置持久化存储。当前无法接收或读取询盘。" /></>;
  const records = await store.list(200).catch(() => null);
  const items = records?.map(({ sourceIp: _ip, userAgent: _agent, ...item }) => item) ?? null;
  const { ref } = await searchParams;
  return <AdminList records={items} temporary={store.name === 'memory'} reference={typeof ref === 'string' ? ref : undefined} />;
}
