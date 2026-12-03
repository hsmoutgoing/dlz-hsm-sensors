import { Alert } from 'antd';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCatalogueActor, isCatalogueAuthConfigured } from '@/lib/catalogue-access/session';
import { isCatalogueEnabled, readCatalogue, readTrialInventory } from '@/lib/catalogue/store';
import { CatalogueWorkbench } from './workbench';
import styles from './workbench.module.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '产品目录管理', robots: { index: false, follow: false } };

export default async function CataloguePage() {
  if (!isCatalogueEnabled() || !isCatalogueAuthConfigured()) {
    return <Alert type="info" showIcon title="产品目录后台未启用" description="请联系管理员配置目录数据库和独立的编辑、发布账号。" />;
  }
  const actor = await getCatalogueActor();
  if (!actor) redirect('/admin/catalogue/account');

  try {
    const [state, inventory] = await Promise.all([readCatalogue(), readTrialInventory()]);
    return <CatalogueWorkbench actor={actor} initialState={state} inventory={inventory} localSample={process.env.NODE_ENV === 'development'} />;
  } catch (error) {
    console.error('Catalogue workbench read failed', error instanceof Error ? error.name : 'Unknown error');
    return <section lang="zh-CN" className={styles.workbench}><Alert showIcon type="error" title="暂时无法读取产品目录" description="请检查数据库配置后刷新页面。没有更改已发布内容。" /></section>;
  }
}
