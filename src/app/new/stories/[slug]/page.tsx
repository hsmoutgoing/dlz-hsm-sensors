import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getPublishedHomeData,
  getPublishedStory,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { globalSubNavLinks } from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../../new-fresh.module.css";
import subStyles from "../../subpages.module.css";
import { ArrowRightIcon } from "../../components/icons";
import { NewFreshShell } from "../../components/page-shell";
import { ShareArticleButton } from "../../components/share-button";
import { StoriesGrid } from "../../components/stories-grid";

export const dynamic = "force-dynamic";

export default async function StoryArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const locale = await resolveNewFreshLocale(sp.lang);
  const ui = getNewFreshUiDict(locale);
  const [story, homeData] = await Promise.all([
    getPublishedStory(slug, locale),
    getPublishedHomeData(locale),
  ]);
  if (!story) notFound();

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: "HSM Global",
        sectionHref: "/new",
        links: globalSubNavLinks.map((item) => ({
          ...item,
          active: item.label === "Stories",
        })),
        pageTitleBar: story.title,
      }}
      breadcrumbs={[
        { label: "Home", href: "/new" },
        { label: "Stories", href: "/new/stories/workforce-for-energy-resilience" },
        { label: story.title },
      ]}
    >
      {/* Editorial Article Hero on White */}
      <article>
        <section className={subStyles.articleHeroSection}>
          <div className={styles.container}>
            <div className={subStyles.articleHeroMetaBox}>
              <div className={subStyles.articleEyebrowDash} aria-hidden="true" />
              <p className={subStyles.articleCategory}>{story.category}</p>
              <h1 className={subStyles.articleH1}>{story.title}</h1>
              <p className={subStyles.articleDeck}>{story.deck}</p>
              <div className={subStyles.articleByline}>
                <span>{story.kind}</span>
                <span>·</span>
                <span>{story.readTime}</span>
                <span>·</span>
                <time dateTime={story.dateIso}>{story.dateIso}</time>
              </div>
            </div>
          </div>

          <div className={subStyles.articleHeroPhoto}>
            <img
              src={story.heroImage}
              alt={story.heroAlt}
              referrerPolicy="no-referrer"
            />
          </div>
        </section>

        {/* 4-Column Top-Bordered Share + 01 / 02 / 03 Takeaways Strip (1:1 Match) */}
        <section style={{ background: "var(--nf-white)" }}>
          <div className={styles.container}>
            <div className={subStyles.takeawaysStrip}>
              <div className={subStyles.takeawayCol}>
                <p className={subStyles.shareTitle}>{ui.shareArticle}</p>
                <ShareArticleButton locale={locale} />
              </div>

              {story.takeaways.map((point, idx) => (
                <div key={point} className={subStyles.takeawayCol}>
                  <p className={subStyles.takeawayNumber}>{`0${idx + 1}`}</p>
                  <p className={subStyles.takeawayText}>{point}</p>
                </div>
              ))}
            </div>

            {/* Real ABB 50/50 Alternating Editorial Photo Splits */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 64,
                padding: "56px 0 80px",
              }}
            >
              {story.sections.map((sec, idx) => {
                const textBlock = (
                  <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                    <h2 className={styles.sectionH2}>{sec.heading}</h2>
                    {sec.paragraphs.map((p) => (
                      <p key={p} className={subStyles.articleParagraph}>
                        {p}
                      </p>
                    ))}
                  </div>
                );

                if (!sec.imageSrc) {
                  return (
                    <div
                      key={sec.heading}
                      style={{ maxWidth: 820, marginInline: "auto", width: "100%" }}
                    >
                      {textBlock}
                    </div>
                  );
                }

                const photoBlock = (
                  <div className={subStyles.storyInlinePhoto}>
                    <img
                      src={sec.imageSrc}
                      alt={sec.imageAlt ?? sec.heading}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </div>
                );

                const reverse = idx % 2 === 1;
                return (
                  <div
                    key={sec.heading}
                    className={
                      reverse
                        ? `${subStyles.storySectionSplit} ${subStyles.storySectionSplitReverse}`
                        : subStyles.storySectionSplit
                    }
                  >
                    {reverse ? (
                      <>
                        {photoBlock}
                        {textBlock}
                      </>
                    ) : (
                      <>
                        {textBlock}
                        {photoBlock}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Secondary Careers / Engineering CTA Split with Real ABB Photo */}
        <section className={subStyles.articleSecondaryBanner}>
          <div className={styles.container}>
            {story.secondaryBanner.imageSrc ? (
              <div className={subStyles.campaignPhotoSplit}>
                <div className={subStyles.campaignPhotoWrap}>
                  <img
                    src={story.secondaryBanner.imageSrc}
                    alt={story.secondaryBanner.imageAlt ?? story.secondaryBanner.heading}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                </div>
                <div className={subStyles.splitIntroBody}>
                  <h2 className={styles.sectionH2}>{story.secondaryBanner.heading}</h2>
                  <p>{story.secondaryBanner.body}</p>
                  <Link href={story.secondaryBanner.ctaHref} className={styles.pillPrimary}>
                    <span>{story.secondaryBanner.ctaLabel}</span>
                    <ArrowRightIcon size={18} />
                  </Link>
                </div>
              </div>
            ) : (
              <div className={subStyles.splitIntroGrid}>
                <h2 className={styles.sectionH2}>{story.secondaryBanner.heading}</h2>
                <div className={subStyles.splitIntroBody}>
                  <p>{story.secondaryBanner.body}</p>
                  <Link href={story.secondaryBanner.ctaHref} className={styles.pillPrimary}>
                    <span>{story.secondaryBanner.ctaLabel}</span>
                    <ArrowRightIcon size={18} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </article>

      {/* Related Stories */}
      {homeData && !homeData.hiddenBlocks?.includes("stories") && <StoriesGrid data={homeData.stories} />}

      {/* Full-Width Dark Stories Hub Bottom Banner (1:1 ABB Article Footer Promo) */}
      {story.hubBannerImage && (
        <section className={subStyles.darkPromoBanner}>
          <img
            src={story.hubBannerImage}
            alt="Explore more industrial transformation stories"
            className={subStyles.darkPromoBannerImg}
            referrerPolicy="no-referrer"
            loading="lazy"
          />
          <div className={subStyles.darkPromoBannerScrim} />
          <div className={styles.container}>
            <div className={subStyles.darkPromoBannerContent}>
              <div className={styles.heroEyebrowDash} aria-hidden="true" />
              <h2 className={styles.sectionH2} style={{ color: "#ffffff" }}>
                {ui.storiesHubH2}
              </h2>
              <p style={{ color: "rgba(255,255,255,0.9)", fontSize: 16, lineHeight: "26px" }}>
                {ui.storiesHubBody}
              </p>
              <Link href="/new/media" className={styles.pillPrimary}>
                <span>{ui.storiesHubCta}</span>
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}
    </NewFreshShell>
  );
}
