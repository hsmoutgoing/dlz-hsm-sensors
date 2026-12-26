import Link from 'next/link';
import { getI18n } from '@/lib/i18n/server';
import type { Locale } from '@/lib/i18n/shared';
import type { Category, Product } from '@/lib/content-types';
import { ProductViewer } from '@/components/product-viewer';
import { FilmPlayer } from '@/components/catalogue-film';
import { getProductMedia } from '@/lib/product-media';
import { ProductStudio } from './studio';
import { flagshipSlug, Hws10Flagship } from './flagship';
import { RelatedProducts, TechnicalData } from './sections';
import s from './detail.module.css';

function keySpecs(product: Product) {
  const rows = product.specs.flatMap(group => group.rows);
  const wanted = [/\brange\b|measuring distance|detection distance|set-points/i, /\b(output|signal)\b/i, /\b(accuracy|material|connection|mounting|protection)\b/i];
  return Array.from(new Set([...wanted.flatMap(pattern => rows.find(row => pattern.test(row.label)) ?? []), ...rows])).slice(0, 3);
}

export async function ProductDetail({ product: p, category, related = [], locale, newSite }: { product: Product; category: Category; related?: readonly Product[]; locale?: Locale; newSite?: boolean }) {
  if (p.category === 'level' && p.slug === flagshipSlug) return <Hws10Flagship product={p} category={category} related={related} locale={locale} newSite={newSite} />;
  const { t } = await getI18n(locale);
  const media = p.category === 'level' ? getProductMedia(p.slug) : undefined;
  const hasWorkingPrinciple = !!(p.intro || p.highlights.length || media?.view);
  const images = [...new Set([p.image, ...(p.gallery ?? [])])];
  const quote = `${newSite ? '/new/contact' : '/contact'}?intent=quote&model=${encodeURIComponent(p.model)}${newSite ? '' : '#enquiry'}`;
  const catalogueHref = newSite ? '/new/products' : '/products';
  const specs = keySpecs(p);
  const modelSize = Math.min(18, 124 / Math.max(1, p.model.length));
  return <article className={s.sheet} data-product-detail={p.slug}>
    <div className={s.wrap}>
      <nav className={s.crumb} aria-label={t('Breadcrumb')}>
        <Link href={catalogueHref}>{t('Products')}</Link><span aria-hidden="true">/</span><Link href={newSite ? `/new/products?category=${category.slug}#catalogue-66` : `/products/${category.slug}`}>{t(category.shortName)}</Link>
        <span aria-hidden="true">/</span><span aria-current="page">{p.model}</span>
      </nav>
      <section className={s.hero} aria-labelledby="product-heading">
        <div className={s.heroCopy} data-enter>
          <h1 id="product-heading"><span style={{ fontSize: `min(82px, ${modelSize}cqi)` }}>{p.model}</span>{' '}{t(p.name)}</h1>
          {p.variant && <p className={s.variant}>{t(p.variant)}</p>}
          <p>{t(p.summary)}</p>
          {specs.length > 0 && <dl className={s.quick}>{specs.map(({ label, value }, i) => <div key={`${label}-${i}`}><dt>{t(label)}</dt><dd>{t(value)}</dd></div>)}</dl>}
          <div className={s.actions}><Link className={s.primary} href={quote}>{t('Request a quote')}</Link><a href="#technical-data">{t('More technical data')}</a></div>
        </div>
        <ProductStudio key={p.image} images={images} primaryAlt={p.imageAlt} name={`${p.model} ${t(p.name)}`} />
      </section>
    </div>
    <nav className={s.sectionNav} aria-label={t('On this page')}><div className={s.wrap}>
      {hasWorkingPrinciple && <a href="#working-principle">{t('How it works')}</a>}<a href="#technical-data">{t('Technical data')}</a>
      {!!p.applications?.length && <a href="#applications">{t('Typical applications')}</a>}
      {media?.film && <a href="#film">{t('Video')}</a>}<a href="#ordering">{t('Ordering')}</a>
    </div></nav>
    {hasWorkingPrinciple && <section id="working-principle" className={`${s.wrap} ${s.spread}`}>
      <h2>{t('How it works')}</h2>
      <div>{p.intro && <p>{t(p.intro)}</p>}
        {!!p.highlights.length && <ul className={s.notes}>{p.highlights.map((text, i) => <li key={i}>{t(text)}</li>)}</ul>}
        {media?.view && <div className={s.demo}><ProductViewer model={p.model} view={media.view} /></div>}
      </div>
    </section>}
    <TechnicalData product={p} title={t('{model} technical data', { model: p.model })} locale={locale} newSite={newSite} />
    {!!p.applications?.length && <section id="applications" className={`${s.wrap} ${s.spread}`}><h2>{t('Typical applications')}</h2><ul className={s.notes}>{p.applications.map((text, i) => <li key={i}>{t(text)}</li>)}</ul></section>}
    {media?.film && <section id="film" className={`${s.wrap} ${s.spread}`}><div><h2>{t('Video')}</h2><p lang={media.film.language}>{media.film.title}</p></div><FilmPlayer film={media.film} locale={locale} /></section>}
    <section id="ordering" className={s.order}><div className={`${s.wrap} ${s.spread}`}>
      <h2>{t('Not certain {model} is the right unit?', { model: p.model })}</h2>
      <div><p>{t('Send the medium, range, process connection and the signal your control system accepts. We will confirm the model — or tell you which one fits better — before you commit to an order.')}</p>
        {!!p.notes?.length && <><h3>{t('Ordering notes')}</h3><ul className={s.notes}>{p.notes.map((text, i) => <li key={i}>{t(text)}</li>)}</ul></>}
        <div className={s.actions}><Link className={s.primary} href={quote}>{t('Request a quote')}</Link><Link className={s.orderLink} href={newSite ? `/new/contact?intent=custom&model=${encodeURIComponent(p.model)}` : '/custom'}>{t('Custom engineering')}</Link></div>
      </div>
    </div></section>
    <RelatedProducts category={category} products={related} locale={locale} newSite={newSite} />
  </article>;
}
