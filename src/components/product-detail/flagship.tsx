import Image from 'next/image';
import Link from 'next/link';
import { FilmPlayer } from '@/components/catalogue-film';
import { ProductViewer } from '@/components/product-viewer';
import type { Category, Product } from '@/lib/content-types';
import { useTranslations } from '@/lib/i18n/server';
import type { Locale } from '@/lib/i18n/shared';
import { getProductMedia } from '@/lib/product-media';
import { KeywordBand } from './keyword-band';
import { RelatedProducts, TechnicalData } from './sections';
import { ProductStudio } from './studio';
import exterior from './hws10-exterior.webp';
import base from './detail.module.css';
import s from './flagship.module.css';

export const flagshipSlug = 'hws10-float-level-switch';

const applications = [
  {
    title: 'Tank high and low level alarm',
    description: 'Set the alarm heights on the tank drawing. The float triggers a discrete contact at the specified level so the control system knows when to raise an alarm.',
    illustration: '/media/products/hws10-tank-scene.webp',
  },
  {
    title: 'Pump start/stop on sumps and reservoirs',
    description: 'Use separate start and stop levels as inputs to the pump controller. The switch signals the levels; the controller handles the motor load.',
    illustration: '/media/products/hws10-sump-scene.webp',
  },
] as const;

const selection = [
  ['Switch heights', 'Mark each switch height and the required rod length on your tank drawing.'],
  ['Mounting', 'Send the flange specification or thread size and the space available above the vessel.'],
  ['Medium and conditions', 'Include the liquid, operating temperature and pressure, and the type of input on your controller.'],
] as const;

export function Hws10Flagship({ product: p, category, related = [], locale, newSite }: { product: Product; category: Category; related?: readonly Product[]; locale?: Locale; newSite?: boolean }) {
  const t = useTranslations(locale);
  const media = getProductMedia(p.slug);
  const quote = `${newSite ? '/new/contact' : '/contact'}?intent=quote&model=${encodeURIComponent(p.model)}${newSite ? '' : '#enquiry'}`;
  const rows = p.specs.flatMap(group => group.rows);
  const quickSpecs = ['Working pressure', 'Medium temperature', 'Mounting'].flatMap(label => {
    const row = rows.find(row => t(row.label) === t(label));
    return row ? [row] : [];
  });
  const terms = ['Tank high and low level alarm', 'Pump start/stop on sumps and reservoirs', 'Passive dry contact', 'Flange mounting', 'Threaded mounting', ...(p.applications ?? []).slice(2)].map(term => t(term));

  return <article className={`${base.sheet} ${s.flagship}`} data-product-detail={p.slug} data-hws10-flagship>
    <section className={`${s.wrap} ${s.hero}`} aria-labelledby="product-heading">
      <nav className={s.crumb} aria-label={t('Breadcrumb')}>
        <Link href={newSite ? '/new/products' : '/products'}>{t('Products')}</Link><span aria-hidden="true">/</span>
        <Link href={newSite ? `/new/products?category=${category.slug}#catalogue-66` : `/products/${category.slug}`}>{t(category.shortName)}</Link><span aria-hidden="true">/</span>
        <span aria-current="page">{p.model}</span>
      </nav>
      <div className={s.heroGrid} data-enter>
        <div className={`${base.heroCopy} ${s.heroCopy}`}>
          <h1 id="product-heading"><span>{p.model}</span>{' '}{t(p.name)}</h1>
          <p className={s.summary}>{t(p.summary)}</p>
          {quickSpecs.length > 0 && <dl className={s.quick}>{quickSpecs.map(row => <div key={row.label}><dt>{t(row.label)}</dt><dd>{t(row.value)}</dd></div>)}</dl>}
          <div className={`${base.actions} ${s.actions}`}>
            <Link className={`${base.primary} ${s.quote}`} href={quote}>{t('Request a quote')}</Link>
            <a href="#technical-data">{t('More technical data')}</a>
          </div>
          <p className={s.disclosure}>{t('HWS10 exterior reconstructed from the catalogue drawing. Not to scale.')}</p>
        </div>
        <ProductStudio key={p.image} images={[p.image]} hws10 primaryAlt={p.imageAlt} name={`${p.model} ${t(p.name)}`} />
      </div>
      <nav className={s.jump} aria-label={t('On this page')}>
        <a href="#applications">{t('Typical applications')}</a><a href="#ordering">{t('Ordering')}</a>
        {media?.film && <a href="#film">{t('Video')}</a>}
        <a href="#technical-data">{t('Technical data')}</a><a href="#working-principle">{t('How it works')}</a>
      </nav>
    </section>

    <section id="applications" className={s.applicationSection} aria-labelledby="hws10-applications-heading">
      <div className={s.wrap}>
        <div className={s.applicationHead}><h2 id="hws10-applications-heading">{t('Liquid levels that need an action')}</h2></div>
        {applications.map(({ title, description, illustration }) => <div key={title} className={s.application}>
          <div className={s.applicationCopy}><h3>{t(title)}</h3><p>{t(description)}</p></div>
          <div className={s.applicationImage}>
            <Image src={illustration} alt="" fill sizes="(max-width: 760px) 92vw, (max-width: 1440px) 52vw, 720px" />
          </div>
        </div>)}
      </div>
    </section>

    <section id="ordering" className={s.configuration} aria-labelledby="hws10-ordering-heading">
      <div className={`${s.wrap} ${s.configurationGrid}`}>
        <div className={s.configurationCopy}>
          <h2 id="hws10-ordering-heading">{t('Specify the switch for your vessel')}</h2>
          <dl>{selection.map(([name, description]) => <div key={name}><dt>{t(name)}</dt><dd>{t(description)}</dd></div>)}</dl>
          {p.notes?.length ? <ul className={base.notes}>{p.notes.map((note, index) => <li key={index}>{t(note)}</li>)}</ul> : null}
          <Link className={`${base.primary} ${s.quote}`} href={quote}>{t('Request a quote')}</Link>
        </div>
        <div className={s.crop}>
          <Image src={exterior} alt={t('Detail of the HWS10 guide rod and float reconstruction')} fill sizes="(max-width: 760px) 92vw, 54vw" />
        </div>
      </div>
    </section>

    {media?.film && <section id="film" className={`${s.wrap} ${s.film}`} aria-labelledby="hws10-film-heading">
      <h2 id="hws10-film-heading">{t('HWS10 in the catalogue film')}</h2>
      <p>{t('The HWS10 appears from 0:06 to 0:12 in this overview of four instruments.')}</p>
      <FilmPlayer locale={locale} film={{ ...media.film, poster: '/media/products/hws10-catalogue-film.jpg' }} />
    </section>}

    <TechnicalData product={p} title={t('Technical data')} locale={locale} newSite={newSite} operation={
      <div id="working-principle" className={s.operation}>
        <h3>{t('How it works')}</h3>
        <p>{t(p.intro)}</p>
        {p.highlights.length > 0 && <ul className={base.notes}>{p.highlights.map((item, index) => <li key={index}>{t(item)}</li>)}</ul>}
        {media?.view && <ProductViewer model={p.model} view={media.view} />}
      </div>
    } />
    <RelatedProducts category={category} products={related} locale={locale} newSite={newSite} />
    <KeywordBand terms={[...new Set(terms)]} />
  </article>;
}
