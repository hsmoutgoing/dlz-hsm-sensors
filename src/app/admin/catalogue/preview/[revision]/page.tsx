import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { Alert, Button, Card, Descriptions, Flex, Tag, Typography } from 'antd';
import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { readCataloguePreview, isCatalogueEnabled } from '@/lib/catalogue/store';
import { privateCatalogueImage } from '@/lib/catalogue/types';
import { getProduct } from '@/lib/products';
import { applyCatalogueContent } from '@/lib/catalogue/published';
import { chineseCatalogueContent } from '@/lib/catalogue/localized-content';
import { ProductDetail } from '@/components/product-detail/detail';
import { getCategory } from '@/lib/categories';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '内部产品版本预览', robots: { index: false, follow: false } };

export default async function CataloguePreview({ params }: { params: Promise<{ revision: string }> }) {
  if (!isCatalogueEnabled()) notFound();
  if (!await getCatalogueActor()) redirect('/admin/catalogue/account');
  const { revision: id } = await params;
  const state = await readCataloguePreview(id);
  const revision = state && [state.submitted, state.draft, ...state.history].find(entry => entry?.id === id);
  const category = state && getCategory(state.category);
  if (!state || !revision || !category) notFound();
  const { sku, model } = state;
  const label = state.published?.id === id ? state.listed ? '当前展示' : '已批准，未上架' : state.submitted?.id === id ? '待审核' : state.draft?.id === id ? '已保存草稿' : '历史版本';
  const content = chineseCatalogueContent(revision.content);
  const product = applyCatalogueContent(getProduct(sku) ?? { slug: sku, model, category: category.slug, intro: '', highlights: [] },
    { ...content, image: privateCatalogueImage(content.image) });

  return <>
    <Alert type="info" showIcon title={<Flex align="center" gap="small" wrap>
      <Typography.Text strong>{model} · 内部预览</Typography.Text><Tag>{label}</Tag><Typography.Text code>{revision.id.slice(0, 8)}</Typography.Text>
    </Flex>} action={<Button size="small" href={`/admin/catalogue?sku=${encodeURIComponent(sku)}`}>返回产品库</Button>} />
    {content.image ? <ProductDetail product={product} category={category} locale="zh" /> : <Card lang="zh-CN" className="mx-auto mt-4 max-w-3xl">
      <Typography.Title level={1}>{model} {content.name}</Typography.Title>
      <Typography.Paragraph>{content.summary || '尚未填写简介'}</Typography.Paragraph>
      <Alert type="warning" showIcon title="主图未录入。请在产品库补齐信息后查看完整预览。" />
      {content.specs.map(group => <Descriptions key={group.title} title={group.title} size="small" column={1} className="mt-4"
        items={group.rows.map(row => ({ key: row.label, label: row.label, children: row.value }))} />)}
    </Card>}
  </>;
}
