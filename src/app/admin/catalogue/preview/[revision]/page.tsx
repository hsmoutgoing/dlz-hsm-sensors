import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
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
    <p lang="zh-CN" className="mb-4 flex flex-wrap items-center justify-between gap-2 border border-ink-200 bg-white px-4 py-3 text-sm">
      <span>{model} · 内部预览 · {label} · <code>{revision.id.slice(0, 8)}</code></span>
      <Link href={`/admin/catalogue?sku=${encodeURIComponent(sku)}`} prefetch={false} className="text-brand-700 underline">返回产品库</Link>
    </p>
    {content.image ? <ProductDetail product={product} category={category} locale="zh" /> : <section lang="zh-CN" className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">{model} {content.name}</h1>
      <p className="mb-4 mt-2">{content.summary || '尚未填写简介'}</p>
      <p>主图未录入。请在产品库补齐信息后查看完整预览。</p>
      {content.specs.map(group => <section key={group.title} className="mt-4"><h2 className="font-semibold">{group.title}</h2><dl>
        {group.rows.map(row => <div key={row.label} className="flex gap-4"><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
      </dl></section>)}
    </section>}
  </>;
}
