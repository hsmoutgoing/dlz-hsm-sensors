import { Alert } from 'antd';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCatalogueActor, isCatalogueAuthConfigured } from '@/lib/catalogue-access/session';
import { isCatalogueEnabled, readCatalogue, readCatalogueEntries } from '@/lib/catalogue/store';
import { catalogueForEditing } from '@/lib/catalogue/localized-content';
import { getI18n } from '@/lib/i18n/server';
import { categories } from '@/lib/categories';
import { HWS10_SKU } from '@/lib/catalogue/database';
import { CatalogueWorkbench } from './workbench';
import { AdminHeading } from '@/components/admin-ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '产品库', robots: { index: false, follow: false } };

export default async function CataloguePage({ searchParams }: { searchParams: Promise<{ sku?: string | string[] }> }) {
  if (!isCatalogueEnabled() || !isCatalogueAuthConfigured()) {
    return <><AdminHeading title="产品库" /><Alert type="info" showIcon title="产品库未启用" description="请联系管理员配置目录数据库和独立的编辑、管理员账号。" /></>;
  }
  const actor = await getCatalogueActor();
  if (!actor) redirect('/admin/catalogue/account');

  try {
    const inventory = await readCatalogueEntries();
    const { sku } = await searchParams;
    const selected = inventory.find(item => item.sku === (sku ?? HWS10_SKU)) ?? inventory.find(item => item.visibility !== 'archived');
    const state = selected && catalogueForEditing(await readCatalogue(selected.sku));
    const { t } = await getI18n('zh');
    return <CatalogueWorkbench actor={actor} initialState={state} initialInventory={inventory}
      categories={categories.map(({ slug, shortName }) => ({ value: slug, label: t(shortName) }))} />;
  } catch (error) {
    console.error('Catalogue workbench read failed', error instanceof Error ? error.name : 'Unknown error');
    return <><AdminHeading title="产品库" /><Alert showIcon type="error" title="暂时无法读取产品库" description="请检查数据库配置后刷新页面。没有更改已发布内容。" /></>;
  }
}
