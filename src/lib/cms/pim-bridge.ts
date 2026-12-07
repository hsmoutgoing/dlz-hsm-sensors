import "server-only";
import { getPublicProducts, productPath } from "@/lib/catalogue/published";
import zhMessages from "@/lib/i18n/messages/zh.json";
import { createTranslator, type Locale } from "@/lib/i18n/shared";
import { products as staticProducts } from "@/lib/products";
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
    category: string;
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
    href: productPath({ category: p.category as never, slug: p.slug }),
    specGroups: p.specs.map((g) => ({
      title: tx(g.title),
      rows: g.rows.map((r) => ({ label: tx(r.label), value: tx(r.value) })),
    })),
  };
}

/**
 * Reads all 66 live published HSM sensor products from the existing PIM
 * Catalogue (`catalogue_p0` + bundled baseline fallback).
 */
export async function listAvailableCatalogueSkus(
  locale: Locale = "en",
): Promise<CmsLinkedCatalogueModel[]> {
  try {
    const live = await getPublicProducts(locale);
    return live.map((p) => toLinkedModel(p, locale));
  } catch {
    return staticProducts.map((p) => toLinkedModel(p, locale));
  }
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
  const skus = productLine.linkedCatalogueSkus ?? [];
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
