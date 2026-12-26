import 'server-only';
import { cache } from 'react';
import { categories } from '@/lib/categories';
import type { CategorySlug, Product } from '@/lib/content-types';
import { getI18n } from '@/lib/i18n/server';
import type { Locale } from '@/lib/i18n/shared';
import { generatedProductImage } from '@/lib/generated-product-images';
import { products as staticProducts } from '@/lib/products';
import { catalogueContentForLocale } from './localized-content';
import { readPublicCatalogue } from './store';
import type { CatalogueContent } from './types';
import { currentModel, withdrawnModels } from './range';
import { withoutCatalogueSpecIds } from './spec-identities';

export function applyCatalogueContent(product: Omit<Product, keyof CatalogueContent>, content: CatalogueContent): Product {
  return { ...product, name: content.name, summary: content.summary, specs: withoutCatalogueSpecIds(content.specs), image: content.image, imageAlt: content.imageAlt };
}

export type PublicProduct = Product & { readonly modifiedAt?: string };

const staticByPath = new Map(staticProducts.map((product, index) => [`${product.category}/${product.slug}`, { product, index }]));

// Memoize the database snapshot for metadata, content and related links in a
// single request. An empty publication is authoritative; only null means off.
const readSnapshot = cache(readPublicCatalogue);

export async function getPublicProducts(locale?: Locale): Promise<readonly PublicProduct[]> {
  const rows = await readSnapshot();
  if (rows === null) return staticProducts.filter(product => !withdrawnModels.has(product.model));

  const language = locale ?? (await getI18n()).locale;
  return rows.map(({ sku, category, model, content, modifiedAt }) => {
    const match = staticByPath.get(`${category}/${sku}`);
    const selected = catalogueContentForLocale(content, language);
    if (model === 'HWS20') {
      selected.summary = selected.summary.replace("The HWS20 shares the HWS10's reed-on-rod principle", 'The HWS20 uses a rod-mounted reed switch')
        .replace('HWS20采用与HWS10相同的', 'HWS20采用');
    }
    if (category === 'ultrasonic') {
      selected.summary = currentModel(selected.summary);
      selected.imageAlt = currentModel(selected.imageAlt);
    }
    // The pilot's helper uses HWS10 as alt text for a newly uploaded image.
    // In any other locale the model code is a language-neutral fallback.
    const localized = language !== 'zh' && content.english && content.image !== content.english.image
      ? { ...selected, imageAlt: `${model} ${selected.name}` }
      : selected;
    const product = applyCatalogueContent({
      ...match?.product,
      intro: match?.product.intro ?? '',
      highlights: match?.product.highlights ?? [],
      slug: sku, category, model,
    }, localized);
    return { product: { ...product, modifiedAt }, order: match?.index ?? Infinity };
  }).sort((a, b) => a.order - b.order || a.product.slug.localeCompare(b.product.slug)).map(({ product }) => product);
}

export function publicCategoryCounts(products: readonly Pick<Product, 'category'>[]): Record<CategorySlug, number> {
  const counts = Object.fromEntries(categories.map(({ slug }) => [slug, 0])) as Record<CategorySlug, number>;
  for (const { category } of products) counts[category]++;
  return counts;
}

/** Static family introductions describe the whole original range. */
export function hasCompleteStaticFamily(category: CategorySlug, products: readonly PublicProduct[]): boolean {
  const listed = new Set(products.filter(product => product.category === category).map(product => product.slug));
  return staticProducts.every(product => product.category !== category || listed.has(product.slug));
}

/** Prefer the approved primary image; alternate studio renders belong to the static catalogue only. */
export function publicCardImage(product: PublicProduct): string {
  return product.modifiedAt === undefined ? generatedProductImage(product.model) ?? product.image : product.image;
}

export function productPath(product: Pick<Product, 'category' | 'slug'>): string {
  return `/products/${product.category}/${product.slug}`;
}

/** Gate editorial product photos using the known static image's exact route. */
export function isPublicProductImage(products: readonly PublicProduct[], image: string): boolean {
  return staticProducts.some(product => product.image === image && products.some(p => p.category === product.category && p.slug === product.slug));
}
