import "server-only";
import { getPublication } from "@/lib/cms/publication";
import { listAvailableCatalogueSkus } from "@/lib/cms/pim-bridge";
import { publicDownloads } from "@/lib/cms/documents";
import type { CmsArticlePayload, CmsIndustryPayload, CmsProductLinePayload, CmsSiteLocale } from "@/lib/cms/types";
import { rankSearch, type SearchHit } from "./search-ranking";

export async function searchPublished(query: string, locale: CmsSiteLocale, limit = 60) {
  if (!query.trim()) return [];
  const other = locale === "en" ? "zh" : "en";
  const [site, alternate, products, translated] = await Promise.all([
    getPublication(locale), getPublication(other), listAvailableCatalogueSkus(locale), listAvailableCatalogueSkus(other),
  ]);
  const translatedProducts = new Map(translated.map(product => [product.sku, product]));
  const hits: SearchHit[] = products.map(product => {
    const companion = translatedProducts.get(product.sku);
    const specs = [product, companion].flatMap(item => item?.specGroups.flatMap(group => group.rows.map(row => row.label + " " + row.value)) ?? []);
    return { href: product.href, title: product.model + " · " + product.name, description: product.summary,
      models: [product.model], kind: "model", terms: [product.category, companion?.name, companion?.summary, ...specs].join(" ") };
  });
  const sources: { title: string; assetId?: string; size: string; parent: string }[] = [];
  for (const series of site.list<CmsProductLinePayload>("product_line:")) {
    const companion = alternate.get<CmsProductLinePayload>("product_line:" + series.slug);
    hits.push({ href: "/new/products/" + series.slug, title: series.shortTitle,
      description: series.heroTagline, kind: "series",
      models: [...series.specHeaders, ...companion?.specHeaders ?? []].map(header => header.split(" (")[0]).filter(header => /^[a-z0-9-]*\d[a-z0-9-]*$/i.test(header)),
      terms: [companion?.shortTitle, companion?.heroTagline, series.heroTitle, companion?.heroTitle, ...series.specHeaders, ...companion?.specHeaders ?? []].join(" ") });
    sources.push(...(series.downloads ?? []).map(file => ({ ...file, parent: series.shortTitle })));
  }
  for (const industry of site.list<CmsIndustryPayload>("industry:")) {
    const companion = alternate.get<CmsIndustryPayload>("industry:" + industry.slug);
    hits.push({ href: "/new/industries/" + industry.slug, title: industry.name, description: industry.heroSubtitle,
      kind: "industry", terms: [industry.introHeading, companion?.name, companion?.heroSubtitle, companion?.introHeading].join(" ") });
  }
  for (const article of site.list<CmsArticlePayload>("article:")) {
    const story = article.channel === "story";
    const companion = alternate.get<CmsArticlePayload>("article:" + (story ? "story:" : "press:") + article.slug);
    hits.push({ href: "/new/" + (story ? "stories/" : "news/") + article.slug, title: article.title,
      description: article.excerpt, kind: "article", terms: [companion?.title, companion?.excerpt].join(" ") });
    if (!story) sources.push(...(article.downloads ?? []).map(file => ({ ...file, title: file.label, parent: article.title })));
  }
  const candidates = sources.filter(file => rankSearch([{ href: "", kind: "document", title: file.title, description: file.parent }], query).length);
  for (const file of await publicDownloads(candidates)) {
    if (!hits.some(hit => hit.href === file.href)) hits.push({ href: file.href, title: file.title,
      description: file.parent + " · PDF · " + file.size, kind: "document" });
  }
  return rankSearch(hits, query).slice(0, limit);
}
