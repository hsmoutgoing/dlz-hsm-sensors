import 'server-only';
import { currentModel } from '../catalogue/range';
import { getPublicProducts } from '@/lib/catalogue/published';
import { getInquirySubject } from '@/lib/cms/loader';
import type { Locale } from '@/lib/i18n/shared';
import { i18nForLocale } from '@/lib/i18n/server';
import type { InquirySelection } from '@/lib/contact-schema';

export type Subject = InquirySelection & { name: string; category: string; source: string };

export async function inquiryModels(locale: Locale) {
  const products = await getPublicProducts(locale);
  return products.map(({ model, name, category }) => ({
    kind: 'model' as const, key: model, category, name: i18nForLocale(locale).t(name),
    source: '/new/products',
  }));
}

/** Use only published records, not names or source URLs supplied by the browser. */
export async function resolveSubject(selection: InquirySelection, locale: Locale): Promise<Subject | null> {
  const { kind, key } = selection;
  if (kind === 'model') {
    return (await inquiryModels(locale)).find(item => item.key.toLowerCase() === currentModel(key).toLowerCase()) ?? null;
  }
  const name = await getInquirySubject(kind, key, locale);
  if (!name) return null;
  const section = kind === 'series' ? 'products' : 'industries';
  return { kind, key, name, category: kind, source: `/new/${section}/${encodeURIComponent(key)}` };
}
