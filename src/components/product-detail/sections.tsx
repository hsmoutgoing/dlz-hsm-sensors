import Link from 'next/link';
import { MediaFrame } from '@/components/media-frame';
import type { Category, Product } from '@/lib/content-types';
import { useTranslations } from '@/lib/i18n/server';
import type { Locale } from '@/lib/i18n/shared';
import { site } from '@/lib/site';
import { newModelPath } from '@/lib/new-fresh/product-path';
import s from './detail.module.css';

export function TechnicalData({ product: p, title, operation, locale, newSite }: { product: Product; title: string; operation?: React.ReactNode; locale?: Locale; newSite?: boolean }) {
  const t = useTranslations(locale);
  return <section id="technical-data" tabIndex={-1} className={s.data} aria-labelledby="technical-data-heading">
    <div className={`${s.wrap} ${s.spread}`}>
      <div>
        <h2 id="technical-data-heading">{title}</h2>
        <p>{t('Values are for the standard configuration. Ranges, threads, probe lengths and output types outside this table are available on request — the datasheet revision for a custom build is issued with the quotation.')}</p>
        <div className={s.specLinks}>
          <Link className={s.textLink} href={`${newSite ? '/new/contact' : '/contact'}?intent=datasheet&model=${encodeURIComponent(p.model)}${newSite ? '' : '#enquiry'}`}>{t('Request the PDF datasheet →')}</Link>
          <a className={s.textLink} href={`mailto:${site.contact.email}?subject=${encodeURIComponent(`Datasheet request — ${p.model}`)}`}>{t('Email an engineer')}</a>
        </div>
        {operation}
      </div>
      <div className={s.tables}>{p.specs.length ? p.specs.map((group, groupIndex) => <table key={`${group.title}-${groupIndex}`}>
        <caption>{t(group.title)}</caption>
        <tbody>{group.rows.map(({ label, value }, index) => <tr key={`${label}-${index}`}><th scope="row">{t(label)}</th><td>{t(value)}</td></tr>)}</tbody>
      </table>) : <p>{t('Detailed specifications for this model are supplied as a datasheet. Request a quote and we will send the current revision with the price.')}</p>}</div>
    </div>
  </section>;
}

export function RelatedProducts({ category, products, locale, newSite }: { category: Category; products: readonly Product[]; locale?: Locale; newSite?: boolean }) {
  const t = useTranslations(locale);
  if (!products.length) return null;
  return <section className={`${s.wrap} ${s.related}`}>
    <div>
      <h2>{t('Other {category} instruments', { category: t(category.shortName) })}</h2>
      <Link className={s.textLink} href={newSite ? `/new/products?category=${category.slug}#catalogue-66` : `/products/${category.slug}`}>{t('All {category} models', { category: t(category.shortName) })}</Link>
    </div>
    <ul>{products.map(item => <li key={item.slug}>
      <Link className={s.relatedItem} href={newSite ? newModelPath(item) : `/products/${item.category}/${item.slug}`}>
        <MediaFrame className={s.relatedImage} src={item.image} alt="" sizes="68px" preserveFraming />
        <span><strong>{item.model}</strong><small>{t(item.name)}</small></span>
      </Link>
    </li>)}</ul>
  </section>;
}
