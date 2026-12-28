import "server-only";
import { translate } from './translate';
import { activeFeature } from "@/lib/cms/featured";
import { getPublication } from "@/lib/cms/publication";
import { listAvailableCatalogueSkus } from "@/lib/cms/pim-bridge";
import type { CmsHomePagePayload, CmsProductLinePayload, CmsSiteLocale } from "@/lib/cms/types";

export async function featuredProducts(home: CmsHomePagePayload, locale: CmsSiteLocale) {
  const active = (home.featuredProducts ?? []).filter(item => activeFeature(item, Date.now()));
  const [site, models] = await Promise.all([getPublication(locale), listAvailableCatalogueSkus(locale)]);
  if (!home.featuredProducts?.length) {
    const ultrasonic = models.filter(item => item.category === 'ultrasonic' && item.model.startsWith('HSMUF'));
    const popular = ultrasonic.find(item => item.model === 'HSMUF300-18GM45');
    const vibrationModels = models.filter(item => item.category === 'vibration');
    const wireless = vibrationModels.find(item => item.sku === 'hsmwz-211');
    const wired = vibrationModels.find(item => item.sku === 'hsmwz-121');
    const vibration = wireless ?? wired ?? vibrationModels[0];
    return [vibration, popular ?? ultrasonic[0]].flatMap(item => {
      if (!item) return [];
      const sensor = item === vibration;
      return [{
        title: translate(locale, sensor ? 'Temperature and vibration sensors' : 'HSMUF ultrasonic sensors'),
        summary: sensor
          ? item.model + ' · ' + (item === wireless ? 'LoRa / FanMesh' : item === wired ? 'RS485' : item.name)
          : (popular ? translate(locale, 'Popular model') + ' · ' : '') + item.model,
        advantage: sensor
          ? { title: translate(locale, 'Monitor temperature and vibration together'), body: wireless && wired
            ? translate(locale, 'Choose wired RS485 or wireless LoRa with FanMesh for machine monitoring.') : item.summary }
          : { title: translate(locale, 'Detect transparent objects without contact'), body: translate(locale, 'The sensor measures echoes, so it can detect clear packaging and glossy surfaces without relying on colour or reflected light.') },
        image: wireless && wired && item === wireless && item.image === '/images/products/hsmwz-211-side.jpg'
          ? '/images/products/temperature-vibration-series.jpg' : item.image,
        video: '', href: item.href,
        quote: '/new/contact?' + new URLSearchParams({ model: item.model, lang: locale, intent: 'quote' }),
        family: translate(locale, 'View all {0} models', sensor ? vibrationModels.length : ultrasonic.length),
        category: item.category,
      }];
    });
  }
  return active.flatMap(feature => {
    const [kind, slug] = feature.target.split(":");
    const model = kind === "model" ? models.find(item => item.sku === slug) : undefined;
    const series = kind === "series" ? site.get<CmsProductLinePayload>("product_line:" + slug) : undefined;
    if (!model && !series) return [];
    const zh = locale === "zh";
    return [{
      title: (zh ? feature.titleZh : feature.titleEn) || (model ? model.model + " · " + model.name : series!.shortTitle),
      summary: (zh ? feature.summaryZh : feature.summaryEn) || (model?.summary ?? series!.heroTagline),
      advantage: null,
      image: feature.imageSrc || (model?.image ?? series!.overviewImage ?? series!.heroPoster),
      family: '', category: '', video: feature.videoSrc,
      href: model?.href ?? "/new/products/" + slug,
      quote: "/new/contact?" + new URLSearchParams(model ? { model: model.model, lang: locale, intent: "quote" } : { series: slug, lang: locale, intent: "quote" }),
    }];
  });
}
