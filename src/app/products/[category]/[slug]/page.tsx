import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ProductDetail } from '@/components/product-detail/detail';
import { JsonLd } from '@/components/json-ld';
import { getI18n } from '@/lib/i18n/server';
import { getCategory } from '@/lib/categories';
import { getPublicProducts, productPath } from '@/lib/catalogue/published';
import { site } from '@/lib/site';
import { breadcrumbSchema, productSchema } from '@/lib/structured-data';

type PageProps = { params: Promise<{ category: string; slug: string }> };

// Catalogue routes are resolved against the publication at request time,
// including slugs created after a deployment.
export const dynamic = 'force-dynamic';

async function resolveProduct(params: PageProps['params']) {
  const { category: categorySlug, slug } = await params;
  const category = getCategory(categorySlug);
  if (!category) notFound();
  const products = await getPublicProducts();
  const product = products.find(p => p.slug === slug && p.category === category.slug);
  if (!product) notFound();
  return { category, product, products };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ product }, { t }] = await Promise.all([resolveProduct(params), getI18n()]);
  const title = `${product.model} ${t(product.name)}${product.variant ? ` — ${t(product.variant)}` : ''}`;
  const url = productPath(product);
  const description = t(product.summary);
  const social = { title: `${title} | ${site.name}`, description, images: [{ url: product.image, alt: t(product.imageAlt) ?? `${product.model} ${t(product.name)}` }] };
  return { title, description, alternates: { canonical: url }, openGraph: { ...social, url }, twitter: { ...social, card: 'summary_large_image' } };
}

export default async function ProductPage({ params }: PageProps) {
  const [{ category, product, products }, { t }] = await Promise.all([resolveProduct(params), getI18n()]);
  const related = products.filter(candidate => candidate.category === category.slug && candidate.slug !== product.slug)
    .map(candidate => ({ candidate, score: (candidate.model.slice(0, 3) === product.model.slice(0, 3) ? 2 : 0) +
      (candidate.variant && product.variant && candidate.variant.split(/[\s/]/)[0] === product.variant.split(/[\s/]/)[0] ? 1 : 0) }))
    .sort((a, b) => b.score - a.score).slice(0, 4).map(({ candidate }) => candidate);

  return <>
    <JsonLd data={productSchema({ ...product, name: t(product.name), summary: t(product.summary) }, { ...category, name: t(category.name) })} />
    <JsonLd data={breadcrumbSchema([{ label: t('Home'), href: '/' }, { label: t('Products'), href: '/products' },
      { label: t(category.shortName), href: `/products/${category.slug}` }, { label: product.model }])} />
    <ProductDetail product={product} category={category} related={related} />
  </>;
}
