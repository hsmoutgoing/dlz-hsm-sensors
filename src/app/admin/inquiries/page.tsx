import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminList } from '@/components/admin-list';
import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { getInquiryStore } from '@/lib/inquiries/store';
import styles from '../desk.module.css';

export const metadata: Metadata = { title: '询盘管理' };
export const dynamic = 'force-dynamic';

export default async function AdminInquiriesPage() {
  const actor = await getCatalogueActor();
  if (!actor) redirect('/admin/catalogue/account?next=inquiries');
  if (actor.role !== 'publisher') redirect('/admin/catalogue');

  const store = getInquiryStore();
  if (store.name === 'unavailable') return <section className={styles.login}>
    <h1>询盘数据库未配置</h1>
    <p>请联系管理员配置持久化存储。当前无法接收或读取询盘。</p>
  </section>;
  const records = await store.list(200).catch(() => null);
  const items = records?.map(({ sourceIp: _ip, userAgent: _agent, ...item }) => item) ?? null;
  return <AdminList records={items} temporary={store.name === 'memory'} />;
}
