import 'server-only';
import { getPublicProducts } from '@/lib/catalogue/published';
import { getInquirySubject } from '@/lib/cms/loader';
import { createTranslator } from '@/lib/i18n/shared';
import zhMessages from '@/lib/i18n/messages/zh.json';
import type { InquirySelection } from '@/lib/contact-schema';

export type Subject = InquirySelection & { name: string; category: string; source: string };
const zh = createTranslator(zhMessages);

export async function inquiryModels(locale: 'zh' | 'en') {
  const products = await getPublicProducts(locale);
  return products.map(({ model, name, category }) => ({
    kind: 'model' as const, key: model, category, name: locale === 'zh' ? zh(name) : name,
    source: '/new/products',
  }));
}

/** Use only published records, not names or source URLs supplied by the browser. */
export async function resolveSubject(selection: InquirySelection, locale: 'zh' | 'en'): Promise<Subject | null> {
  const { kind, key } = selection;
  if (kind === 'model') {
    return (await inquiryModels(locale)).find(item => item.key.toLowerCase() === key.toLowerCase()) ?? null;
  }
  const name = await getInquirySubject(kind, key, locale);
  if (!name) return null;
  const section = kind === 'series' ? 'products' : 'industries';
  return { kind, key, name, category: kind, source: `/new/${section}/${encodeURIComponent(key)}` };
}
