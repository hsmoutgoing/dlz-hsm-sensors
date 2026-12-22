import "server-only";
import { getPublicProducts } from "@/lib/catalogue/published";
import type { CategorySlug } from "@/lib/content-types";
import { newModelPath } from "@/lib/new-fresh/product-path";
import { confirmedSeriesLinks } from "./series-links";
import zhMessages from "@/lib/i18n/messages/zh.json";
import { createTranslator, type Locale } from "@/lib/i18n/shared";
import type {
  CmsLinkedCatalogueModel,
  CmsProductLinePayload,
  HydratedProductLineData,
} from "./types";

const translateZh = createTranslator(zhMessages);

function toLinkedModel(
  p: {
    slug: string;
    model: string;
    name: string;
    category: CategorySlug;
    summary: string;
    image: string;
    specs: readonly {
      readonly title: string;
      readonly rows: readonly { readonly label: string; readonly value: string }[];
    }[];
  },
  locale: Locale = "en",
): CmsLinkedCatalogueModel {
  const tx = (s: string) => (locale === "zh" ? translateZh(s) : s);
  return {
    sku: p.slug,
    model: p.model,
    name: tx(p.name),
    category: p.category,
    summary: tx(p.summary),
    image: p.image,
    href: newModelPath(p),
    specGroups: p.specs.map((g) => ({
      title: tx(g.title),
      rows: g.rows.map((r) => ({ label: tx(r.label), value: tx(r.value) })),
    })),
  };
}


export async function listAvailableCatalogueSkus(
  locale: Locale = "en",
): Promise<CmsLinkedCatalogueModel[]> {
  const live = await getPublicProducts(locale);
  return live.map((product) => toLinkedModel(product, locale));
}

/**
 * Resolves `linkedCatalogueSkus` on a CMS Product Line into live PIM sensor
 * specifications so any edit approved in `/admin/catalogue` propagates
 * automatically into `/new/products/[slug]`.
 */
export async function hydrateProductLineWithCatalogue(
  productLine: CmsProductLinePayload,
  locale: Locale = "en",
): Promise<HydratedProductLineData> {
  const skus = confirmedSeriesLinks(productLine.slug, productLine.linkedCatalogueSkus, productLine.catalogueLinksConfirmed);
  if (skus.length === 0) {
    return { ...productLine, linkedModels: [] };
  }

  const all = await listAvailableCatalogueSkus(locale);
  const bySku = new Map(all.map((m) => [m.sku, m]));
  const linkedModels: CmsLinkedCatalogueModel[] = [];
  for (const sku of skus) {
    const found = bySku.get(sku);
    if (found) linkedModels.push(found);
  }

  return {
    ...productLine,
    linkedModels,
  };
}
