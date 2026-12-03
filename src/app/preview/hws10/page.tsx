import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProduct } from '@/lib/products';
import { withPublishedCatalogue } from '@/lib/catalogue/published';
import { HWS10_DEFAULT_SUMMARY } from '@/lib/catalogue/types';
import { HwsSheet } from './sheet';

export const metadata: Metadata = { title: 'HWS10 · Local design study', robots: { index:false, follow:false } };
export const dynamic = 'force-dynamic';
export default async function SamplePage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  const product = getProduct('hws10-float-level-switch');
  if (!product) notFound();
  return <HwsSheet product={await withPublishedCatalogue({ ...product, summary: HWS10_DEFAULT_SUMMARY, imageAlt: 'Manufacturer’s catalogue drawing of the HWS10 flange-mounted configuration' })} />;
}
