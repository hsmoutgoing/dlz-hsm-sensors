import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import type { CmsHomePagePayload, CmsSiteLocale } from "@/lib/cms/types";
import { featuredProducts } from "@/lib/new-fresh/featured-products";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";

export async function FeaturedProducts({ home, locale }: { home: CmsHomePagePayload; locale: CmsSiteLocale }) {
  const items = await featuredProducts(home, locale);
  if (!items.length || home.hiddenBlocks?.includes("featuredProducts")) return null;
  const zh = locale === "zh";
  return <section className={subStyles.catalogueSection} aria-labelledby="featured-products-title">
    <div className={styles.container}>
      <h2 className={styles.sectionH2} id="featured-products-title">{zh ? "主推产品" : translate(locale, "Featured products")}</h2>
      <div className={subStyles.flagshipCardsGrid}>
        {items.map(item => <article key={item.href} className={subStyles.flagshipCard}>
          <div className={subStyles.flagshipCardMedia}>
            {item.video ? <video className={subStyles.featuredVideo} controls preload="none" poster={item.image} src={item.video} aria-label={item.title} />
              : <img src={item.image} alt={item.title} loading="lazy" />}
          </div>
          <div className={subStyles.flagshipCardBody}>
            <h3 className={subStyles.flagshipCardTitle}>{item.title}</h3>
            <p className={subStyles.flagshipCardDesc}>{item.summary}</p>
            <div className={subStyles.selectionTools}>
              <Link className={styles.pillPrimary} href={item.href + "?lang=" + locale}>{zh ? "查看详情" : translate(locale, "View details")}</Link>
              <Link className={styles.pillOutlineLight} href={item.quote}>{zh ? "产品询价" : translate(locale, "Request a quote")}</Link>
            </div>
          </div>
        </article>)}
      </div>
    </div>
  </section>;
}
