import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { readCatalogue, isCatalogueEnabled } from '@/lib/catalogue/store';
import { HWS10_SKU } from '@/lib/catalogue/database';
import { privateCatalogueImage } from '@/lib/catalogue/types';
import { getProduct } from '@/lib/products';
import { applyCatalogueContent } from '@/lib/catalogue/published';
import { HwsSheet } from '@/app/preview/hws10/sheet';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'HWS10 · 内部版本预览', robots: { index: false, follow: false } };

export default async function CataloguePreview({ params }: { params: Promise<{ revision: string }> }) {
  if (!isCatalogueEnabled()) notFound();
  if (!await getCatalogueActor()) redirect('/admin/catalogue/account');
  const { revision: id } = await params;
  const state = await readCatalogue();
  const revision = [state.submitted, state.draft, ...state.history].find((entry) => entry?.id === id);
  const base = getProduct(HWS10_SKU);
  if (!revision || !base) notFound();
  const label = state.published.id === id ? '当前展示' : state.submitted?.id === id ? '待审核' : state.draft?.id === id ? '已保存草稿' : '历史版本';
  const product = applyCatalogueContent(base, { ...revision.content, image: privateCatalogueImage(revision.content.image) });

  return <>
    <p lang="zh-CN" className="mb-4 flex flex-wrap items-center justify-between gap-2 border border-ink-200 bg-white px-4 py-3 text-sm">
      <span>内部预览 · {label} · <code>{revision.id.slice(0, 8)}</code></span>
      <Link href="/admin/catalogue" prefetch={false} className="text-brand-700 underline">返回产品目录管理</Link>
    </p>
    <HwsSheet product={product} study={process.env.NODE_ENV === 'development'} />
  </>;
}
