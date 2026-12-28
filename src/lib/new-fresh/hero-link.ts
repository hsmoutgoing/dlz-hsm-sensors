import type { Locale } from '@/lib/i18n/shared';
import type { CtaLink } from './schema';
import { translate } from './translate';

export function heroLink(cta: CtaLink, locale: Locale): CtaLink {
  const legacy = cta.href === '/new/engineered-to-outrun' && (
    cta.label === 'Explore our capability' ||
    cta.label === translate(locale, 'Explore our capability') ||
    (locale === 'zh' && cta.label === '探索核心能力')
  );
  const products = '/new/products?lang=' + locale;
  if (legacy || !cta.href) return { href: products, label: translate(locale, 'Browse products') };
  return cta.href === '/new/products' ? { ...cta, href: products } : cta;
}
