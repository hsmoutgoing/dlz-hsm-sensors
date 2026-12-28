import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import type { CmsHomePagePayload, CmsSiteLocale } from "@/lib/cms/types";
import { featuredProducts } from "@/lib/new-fresh/featured-products";
import { Reveal } from './reveal';
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";

export async function FeaturedProducts({ home, locale }: { home: CmsHomePagePayload; locale: CmsSiteLocale }) {
  const items = await featuredProducts(home, locale);
  if (!items.length || home.hiddenBlocks?.includes("featuredProducts")) return null;
  const zh = locale === "zh";
  const advantages = items.filter(item => item.advantage);
  return <section aria-labelledby="featured-products-title">
    <div className={styles.container}>
      <h2 className={subStyles.featureHeading} id="featured-products-title">{zh ? "主推产品" : translate(locale, "Featured products")}</h2>
      <div className={subStyles.featuredGrid}>
        {items.map(item => <article key={item.href} className={subStyles.flagshipCard}>
          <div className={subStyles.flagshipCardMedia}>
            {item.video ? <video className={subStyles.featuredVideo} controls preload="none" poster={item.image} src={item.video} aria-label={item.title} />
              : <Link href={item.href + "?lang=" + locale}><img src={item.image} alt={item.title} /></Link>}
          </div>
          <div className={subStyles.flagshipCardBody}>
            <h3 className={subStyles.flagshipCardTitle}>{item.title}</h3>
            <p className={subStyles.flagshipCardDesc}>{item.summary}</p>
            <div className={subStyles.selectionTools}>
              <Link className={styles.pillPrimary} href={item.href + "?lang=" + locale}>{zh ? "查看详情" : translate(locale, "View details")}</Link>
              {item.family && <Link className={styles.pillOutlineLight} href={'/new/products?category=' + item.category + '&lang=' + locale + '#catalogue-66'}>{item.family}</Link>}
              <Link className={styles.pillOutlineLight} href={item.quote}>{zh ? "产品询价" : translate(locale, "Request a quote")}</Link>
            </div>
          </div>
        </article>)}
      </div>
      {advantages.length > 0 && <section className={subStyles.productBenefits}>
        <h2 className={styles.sectionH2}>{translate(locale, 'Product advantages')}</h2>
        {advantages.map(item => <Reveal key={item.href}>
          <h3 className={subStyles.flagshipCardTitle}>{item.advantage?.title}</h3>
          <p className={subStyles.flagshipCardDesc}>{item.advantage?.body}</p>
        </Reveal>)}
      </section>}
    </div>
  </section>;
}
