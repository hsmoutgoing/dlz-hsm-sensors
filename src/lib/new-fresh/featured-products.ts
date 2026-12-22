import "server-only";
import { activeFeature } from "@/lib/cms/featured";
import { getPublication } from "@/lib/cms/publication";
import { listAvailableCatalogueSkus } from "@/lib/cms/pim-bridge";
import type { CmsHomePagePayload, CmsProductLinePayload, CmsSiteLocale } from "@/lib/cms/types";

export async function featuredProducts(home: CmsHomePagePayload, locale: CmsSiteLocale) {
  const active = (home.featuredProducts ?? []).filter(item => activeFeature(item, Date.now()));
  if (!active.length) return [];
  const [site, models] = await Promise.all([getPublication(locale), listAvailableCatalogueSkus(locale)]);
  return active.flatMap(feature => {
    const [kind, slug] = feature.target.split(":");
    const model = kind === "model" ? models.find(item => item.sku === slug) : undefined;
    const series = kind === "series" ? site.get<CmsProductLinePayload>("product_line:" + slug) : undefined;
    if (!model && !series) return [];
    const zh = locale === "zh";
    return [{
      title: (zh ? feature.titleZh : feature.titleEn) || (model ? model.model + " · " + model.name : series!.shortTitle),
      summary: (zh ? feature.summaryZh : feature.summaryEn) || (model?.summary ?? series!.heroTagline),
      image: feature.imageSrc || (model?.image ?? series!.overviewImage ?? series!.heroPoster),
      video: feature.videoSrc,
      href: model?.href ?? "/new/products/" + slug,
      quote: "/new/contact?" + new URLSearchParams(model ? { model: model.model, lang: locale, intent: "quote" } : { series: slug, lang: locale, intent: "quote" }),
    }];
  });
}
