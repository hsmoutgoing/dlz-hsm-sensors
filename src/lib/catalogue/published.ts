import 'server-only';
import { cache } from 'react';
import type { Product } from '@/lib/content-types';
import { HWS10_SKU } from './database';
import { readPublishedHws10 } from './store';
import type { CatalogueContent } from './types';

export function applyCatalogueContent(product: Product, content: CatalogueContent): Product {
  return { ...product, name: content.name, summary: content.summary, specs: content.specs, image: content.image, imageAlt: content.imageAlt };
}

// Share a single published snapshot between metadata and page rendering.
const published = cache(readPublishedHws10);

export async function withPublishedCatalogue(product: Product): Promise<Product> {
  if (product.slug !== HWS10_SKU) return product;
  const content = await published();
  return content ? applyCatalogueContent(product, content) : product;
}

export async function withPublishedCatalogueList(products: readonly Product[]): Promise<Product[]> {
  return Promise.all(products.map(withPublishedCatalogue));
}
