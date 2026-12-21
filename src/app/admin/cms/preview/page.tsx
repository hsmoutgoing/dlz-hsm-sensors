import localFont from "next/font/local";
import Link from "next/link";
import { getCmsActor } from "@/lib/cms/auth";
import { getCmsPreviewState, themeToCssVars } from "@/lib/cms/loader";
import { normalizeSiteLocale } from "@/lib/cms/locales";
import { ContactCards } from "@/app/new/components/contact-cards";
import { ContentHighlights } from "@/app/new/components/content-highlights";
import { NewFreshFooter } from "@/app/new/components/footer";
import { NewFreshHeader } from "@/app/new/components/header";
import { NewFreshHero } from "@/app/new/components/hero";
import { IndustriesCarousel } from "@/app/new/components/industries-carousel";
import { NewsGrid } from "@/app/new/components/news-grid";
import { StoriesGrid } from "@/app/new/components/stories-grid";
import { TechShowcase } from "@/app/new/components/tech-showcase";
import { OutrunExperience } from "@/app/new/engineered-to-outrun/outrun-experience";
import { IndustrySolutionsTabs } from "@/app/new/industries/[slug]/industry-tabs";
import { ProductLineView } from "@/app/new/products/[slug]/product-line-view";
import { ChannelPartnerLocator } from "@/app/new/where-to-buy/locator";
import styles from "@/app/new/new-fresh.module.css";
import subStyles from "@/app/new/subpages.module.css";

const monaSans = localFont({
  src: "../../../fonts/mona-sans.woff2",
  weight: "300 700",
  style: "normal",
  display: "swap",
  variable: "--font-nf-mona",
});

export const dynamic = "force-dynamic";

export default async function CmsDraftPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ docKey?: string; rev?: string; locale?: string }>;
}) {
  const actor = await getCmsActor();
  if (!actor) {
    return (
      <div style={{ padding: 40, fontFamily: "system-ui, sans-serif" }}>
        <h2>未授权访问草稿预览</h2>
        <p>请先登录 HSM 管理工作台后再打开实时预览。</p>
      </div>
    );
  }

  const sp = await searchParams;
  const docKey = sp.docKey || "page:home";
  const rev = sp.rev || null;
  const locale = normalizeSiteLocale(sp.locale);
  const preview = await getCmsPreviewState({ docKey, revisionId: rev, locale });
  const hidden = new Set(preview.home.hiddenBlocks ?? []);

  return (
    <div className={monaSans.variable}>
      <div
        className={styles.nfRoot}
        style={themeToCssVars(preview.chrome.theme)}
      >
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 9999,
            background: "rgba(17, 24, 39, 0.92)",
            backdropFilter: "blur(6px)",
            color: "#f3f4f6",
            padding: "6px 16px",
            fontSize: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span>实时预览 · {locale.toUpperCase()}</span>
          <Link
            href={locale === "en" ? "/new" : `/new?lang=${locale}`}
            target="_blank"
            style={{ color: "#93c5fd", textDecoration: "none", fontWeight: 500 }}
          >
            打开线上 /new ↗
          </Link>
        </div>

        <NewFreshHeader data={preview.chrome.header} />

        {preview.campaign ? (
          <OutrunExperience data={preview.campaign} />
        ) : preview.productLine ? (
          <ProductLineView product={preview.productLine} />
        ) : preview.area ? (
          <>
            <section className={`${subStyles.subHero} ${subStyles.subHeroTall}`}>
              <img
                src={preview.area.heroImage}
                alt={preview.area.name}
                className={subStyles.subHeroMedia}
                referrerPolicy="no-referrer"
              />
              <div className={subStyles.subHeroScrim} />
              <div className={subStyles.subHeroContent}>
                <div className={styles.heroEyebrowDash} aria-hidden="true" />
                <p className={styles.heroEyebrow}>BUSINESS AREA</p>
                <h1 className={subStyles.subHeroTitle}>{preview.area.name}</h1>
                <p className={subStyles.subHeroSubtitle}>
                  {preview.area.heroSubtitle}
                </p>
              </div>
            </section>
            <section className={subStyles.campaignFeatureBand}>
              <div className={styles.container}>
                <div className={subStyles.campaignPhotoSplit}>
                  <div className={subStyles.campaignPhotoWrap}>
                    <img
                      src={preview.area.videoPoster}
                      alt={preview.area.challengeHeading}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className={subStyles.splitIntroBody}>
                    <h2 className={styles.sectionH2}>
                      {preview.area.challengeHeading}
                    </h2>
                    <p>{preview.area.challengeBody}</p>
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : preview.industry ? (
          <>
            <section className={`${subStyles.subHero} ${subStyles.subHeroTall}`}>
              <img
                src={preview.industry.heroImage}
                alt={preview.industry.name}
                className={subStyles.subHeroMedia}
                referrerPolicy="no-referrer"
              />
              <div className={subStyles.subHeroScrim} />
              <div className={subStyles.subHeroContent}>
                <div className={styles.heroEyebrowDash} aria-hidden="true" />
                <p className={styles.heroEyebrow}>INDUSTRY SOLUTIONS</p>
                <h1 className={subStyles.subHeroTitle}>
                  {preview.industry.name}
                </h1>
                <p className={subStyles.subHeroSubtitle}>
                  {preview.industry.heroSubtitle}
                </p>
              </div>
            </section>
            <section className={subStyles.splitIntroSection}>
              <div className={styles.container}>
                <div className={subStyles.splitIntroGrid}>
                  <h2 className={styles.sectionH2}>
                    {preview.industry.introHeading}
                  </h2>
                  <div className={subStyles.splitIntroBody}>
                    <p>{preview.industry.introBody}</p>
                  </div>
                </div>
                <div className={subStyles.statsRow}>
                  {preview.industry.stats.map((s) => (
                    <div key={s.label} className={subStyles.statCard}>
                      <p className={subStyles.statValue}>{s.value}</p>
                      <p className={subStyles.statLabel}>{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            <IndustrySolutionsTabs data={preview.industry} />
          </>
        ) : preview.partner ? (
          <ChannelPartnerLocator logo={preview.chrome.theme.logoSrc} partners={[preview.partner]} />
        ) : preview.article ? (
          <article style={{ background: "#ffffff", paddingBottom: 80 }}>
            <section className={subStyles.articleHeroSection}>
              <div className={styles.container}>
                <div className={subStyles.articleHeroMetaBox}>
                  <div
                    className={subStyles.articleEyebrowDash}
                    aria-hidden="true"
                  />
                  <p className={subStyles.articleCategory}>
                    {preview.article.categoryLabel}
                  </p>
                  <h1 className={subStyles.articleH1}>
                    {preview.article.title}
                  </h1>
                  <p className={subStyles.articleDeck}>
                    {preview.article.excerpt}
                  </p>
                </div>
              </div>
              <div className={subStyles.articleHeroPhoto}>
                <img
                  src={preview.article.imageSrc}
                  alt={preview.article.imageAlt}
                  referrerPolicy="no-referrer"
                />
              </div>
            </section>
            <div className={styles.container}>
              <div className={subStyles.articleEditorialBody}>
                {preview.article.paragraphs.map((p, i) =>
                  p.startsWith("## ") ? (
                    <h2 key={i} className={styles.sectionH2}>
                      {p.slice(3)}
                    </h2>
                  ) : (
                    <p key={i} className={subStyles.articleParagraph}>
                      {p}
                    </p>
                  ),
                )}
              </div>
            </div>
          </article>
        ) : (
          <>
            {!hidden.has("hero") && <NewFreshHero data={preview.home.hero} />}
            {!hidden.has("industries") && (
              <IndustriesCarousel data={preview.home.industries} />
            )}
            {!hidden.has("highlights") && (
              <ContentHighlights data={preview.home.highlights} />
            )}
            {!hidden.has("stories") && (
              <StoriesGrid data={preview.home.stories} />
            )}
            {!hidden.has("news") && <NewsGrid data={preview.home.news} />}
            {!hidden.has("technology") && (
              <TechShowcase data={preview.home.technology} />
            )}
            {!hidden.has("contact") && (
              <ContactCards data={preview.home.contact} />
            )}
          </>
        )}

        <NewFreshFooter data={preview.chrome.footer} />
      </div>
    </div>
  );
}
