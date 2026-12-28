import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import {
  getPublishedHomeData,
  getPublishedProductLines,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { listAvailableCatalogueSkus } from "@/lib/cms/pim-bridge";
import { globalSubNavLinks } from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { ContactCards } from "../components/contact-cards";
import { ArrowRightIcon } from "../components/icons";
import { NewFreshShell } from "../components/page-shell";
import { Reveal } from "../components/reveal";
import { StoriesGrid } from "../components/stories-grid";
import { ProductsCatalogueShowcase } from "./products-showcase";
import { FeaturedProducts } from "../components/featured-products";

export const dynamic = "force-dynamic";

export default async function ProductsHubPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const locale = await resolveNewFreshLocale(sp.lang);
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";

  const [homeData, catalogueSkus, flagships] = await Promise.all([
    getPublishedHomeData(locale),
    listAvailableCatalogueSkus(locale),
    getPublishedProductLines(locale),
  ]);

  const matrix = catalogueSkus.filter(item => item.category === 'vibration');

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: ui.brandShort,
        sectionHref: "/new",
        links: globalSubNavLinks.map((item) => ({
          ...item,
          active: item.label === "Products",
        })),
      }}
      breadcrumbs={[
        { label: ui.home, href: "/new" },
        { label: ui.products },
      ]}
    >
      <div className={styles.container}>
        <div className={subStyles.productIntro}>
          <h1 className={styles.sectionH2}>{ui.products}</h1>
          <a href="#catalogue-66" className={styles.pillPrimary}>
            {translate(locale, "All models ({0})", catalogueSkus.length)}
            <ArrowRightIcon size={18} />
          </a>
        </div>
      </div>
      {homeData && <FeaturedProducts home={homeData} locale={locale} />}
      {homeData && !homeData.hiddenBlocks?.includes("stories") && <StoriesGrid data={homeData.stories} />}
      {flagships.length > 0 && <section
        id="flagship-systems"
        className={subStyles.flagshipHubSection}
        aria-labelledby="nf-flagship-systems-h2"
      >
        <div className={styles.container}>
          <Reveal>
            <p className={styles.storyMeta}>
              {isZh ? "系统方案" : translate(locale, "Solutions")}
            </p>
            <h2
              id="nf-flagship-systems-h2"
              className={styles.sectionH2}
              style={{ marginTop: 10 }}
            >
              {isZh ? "产品与系统" : translate(locale, "Products and systems")}
            </h2>
          </Reveal>

          <div className={subStyles.flagshipCardsGrid}>
            {flagships.map((prod) => {
              return (
                <Link
                  key={prod.slug}
                  href={`/new/products/${prod.slug}?lang=${locale}`}
                  className={subStyles.flagshipCard}
                >
                  <div className={subStyles.flagshipCardMedia}>
                    <img
                      src={prod.overviewImage ?? prod.heroPoster}
                      alt={prod.shortTitle}
                      loading="lazy"
                    />
                  </div>
                  <div className={subStyles.flagshipCardBody}>
                    <span className={subStyles.flagshipCardEyebrow}>
                      {prod.areaName}
                    </span>
                    <h3 className={subStyles.flagshipCardTitle}>
                      {prod.heroTitle}
                    </h3>
                    <p className={subStyles.flagshipCardDesc}>
                      {prod.heroTagline}
                    </p>
                    <span className={subStyles.flagshipCardCta}>
                      <span>{isZh ? "查看技术详情" : translate(locale, "View technical details")}</span>
                      <ArrowRightIcon size={16} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>}

      {matrix.length > 0 && <section
        id="model-matrix"
        className={subStyles.modelMatrixBand}
        aria-labelledby="nf-model-matrix-h2"
      >
        <div className={styles.container}>
          <h2 id="nf-model-matrix-h2" className={styles.sectionH2}>
            {translate(locale, "Temperature and vibration sensors")}
          </h2>
          <ul className={subStyles.modelList}>
            {matrix.map(item => (
              <li key={item.sku}>
                <img src={item.image} alt="" loading="lazy" width={112} height={112} />
                <div>
                  <h3>{item.model}</h3>
                  <strong>{item.name}</strong>
                  <p>{item.summary}</p>
                </div>
                <div className={subStyles.modelActions}>
                  <Link href={item.href + "?lang=" + locale}>
                    {translate(locale, "View details")}<ArrowRightIcon size={16} />
                  </Link>
                  <Link href={"/new/contact?" + new URLSearchParams({ model: item.model, lang: locale, intent: "quote" })}>
                    {translate(locale, "Request a quote")}<ArrowRightIcon size={16} />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>}

      <ProductsCatalogueShowcase key={sp.category ?? 'all'} models={catalogueSkus} locale={locale} initialCategory={sp.category} categoryDisplay={homeData?.catalogueCategories} />

      {/* 5. Direct Factory Contact Strip */}
      {homeData && !homeData.hiddenBlocks?.includes("contact") && <ContactCards data={homeData.contact} />}
    </NewFreshShell>
  );
}
