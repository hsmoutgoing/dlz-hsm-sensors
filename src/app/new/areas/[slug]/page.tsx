import { translate } from '@/lib/new-fresh/translate';
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getPublishedBusinessArea,
  getPublishedHomeData,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../../new-fresh.module.css";
import subStyles from "../../subpages.module.css";
import { ContactCards } from "../../components/contact-cards";
import { ArrowRightIcon } from "../../components/icons";
import { NewsGrid } from "../../components/news-grid";
import { NewFreshShell } from "../../components/page-shell";
import { Reveal } from "../../components/reveal";
import { SubHeroVideo } from "../../components/sub-hero-video";

export const dynamic = "force-dynamic";

export default async function BusinessAreaPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const locale = await resolveNewFreshLocale(sp.lang);
  const ui = getNewFreshUiDict(locale);
  const [area, homeData] = await Promise.all([
    getPublishedBusinessArea(slug, locale),
    getPublishedHomeData(locale),
  ]);
  if (!area) notFound();

  const areaNewsBlock = area.areaNews
    ? {
        type: "newsgridpromo" as const,
        heading: area.areaNews.heading,
        cta: {
          label: ui.viewAllNews,
          href: "/new/media",
        },
        items: area.areaNews.items.map((item) => ({
          id: item.id,
          category: item.category,
          title: item.title,
          dateIso: item.dateIso,
          href: item.href,
          imageSrc: item.imageSrc,
          imageAlt: item.imageAlt,
        })),
      }
    : null;

  const isSixCardGrid = area.offerings.length >= 6;

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: area.name,
        sectionHref: `/new/areas/${area.slug}`,
        links: area.subNavLinks.map((item, idx) => ({
          ...item,
          active: idx === 0,
        })),
      }}
      breadcrumbs={[
        { label: "Home", href: "/new" },
        { label: "Business Areas", href: "/new/industries" },
        { label: area.name },
      ]}
    >
      {/* Area Video / Photo Hero (1:1 Real ABB Area Media) */}
      <section className={`${subStyles.subHero} ${subStyles.subHeroTall}`}>
        <SubHeroVideo
          videoSrc={area.heroVideo}
          posterSrc={area.heroImage}
          alt={area.name}
        />
        <div className={subStyles.subHeroScrim} />
        <div className={subStyles.subHeroContent}>
          <div className={styles.heroEyebrowDash} aria-hidden="true" />
          <p className={styles.heroEyebrow}>{ui.areaEyebrow}</p>
          <h1 className={subStyles.subHeroTitle}>{area.name}</h1>
          <p className={subStyles.subHeroSubtitle}>{area.heroSubtitle}</p>
          <div className={subStyles.heroPillStrip}>
            <Link
              href={area.offerings[0]?.href ?? "/new/products"}
              className={styles.pillPrimary}
            >
              <span>{ui.exploreOfferingsCta}</span>
              <ArrowRightIcon size={18} />
            </Link>
            <Link href="/new/contact" className={styles.pillOutlineDark}>
              <span>{ui.contactSalesCta}</span>
              <ArrowRightIcon size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Challenge Feature Split (Playable Spotlight Video or Area Image) */}
      <section className={subStyles.campaignFeatureBand}>
        <div className={styles.container}>
          <div className={subStyles.campaignPhotoSplit}>
            <div className={subStyles.campaignPhotoWrap}>
              {area.spotlightVideo ? (
                <video
                  controls
                  playsInline
                  poster={area.videoPoster}
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                >
                  <source src={area.spotlightVideo} type="video/mp4" />
                </video>
              ) : (
                <img
                  src={area.videoPoster}
                  alt={area.challengeHeading}
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
            <div className={subStyles.splitIntroBody}>
              <Reveal>
                <h2 className={styles.sectionH2}>{area.challengeHeading}</h2>
              </Reveal>
              <p>{area.challengeBody}</p>
              <Link href="/new/where-to-buy" className={styles.pillOutlineLight}>
                <span>{ui.findPartnerCta}</span>
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Column Value Pillars / Service Cards (ABB "MEETING GROWING DEMAND" / "SERVICE & SUPPORT") */}
      {area.pillars && area.pillars.length > 0 && (
        <section className={subStyles.pillarsSection}>
          <div className={styles.container}>
            <Reveal>
              <h2 className={styles.sectionH2}>
                {area.pillarsHeading ?? translate(locale, "WHY {0}", area.name.toUpperCase())}
              </h2>
            </Reveal>
            <div className={subStyles.pillarsGrid}>
              {area.pillars.map((pillar) => {
                const content = (
                  <>
                    {pillar.imageSrc && (
                      <div className={subStyles.pillarCardMedia}>
                        <img
                          src={pillar.imageSrc}
                          alt={pillar.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className={subStyles.pillarCardContent}>
                      <div className={subStyles.pillarCardAccent} aria-hidden="true" />
                      <h3 className={subStyles.pillarCardTitle}>{pillar.title}</h3>
                      <p className={subStyles.pillarCardBody}>{pillar.body}</p>
                    </div>
                  </>
                );

                return pillar.href ? (
                  <Link
                    key={pillar.title}
                    href={pillar.href}
                    className={subStyles.pillarCard}
                  >
                    {content}
                  </Link>
                ) : (
                  <article key={pillar.title} className={subStyles.pillarCard}>
                    {content}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 4-to-6 Portfolio Cards Grid (4:3 Rounded Real Area Photos) */}
      <section className={styles.industriesSection} aria-labelledby="nf-area-offerings">
        <div className={styles.container}>
          <Reveal>
            <h2 id="nf-area-offerings" className={styles.sectionH2}>
              {area.offeringsHeading ?? translate(locale, "FEATURED {0} OFFERINGS", area.name.toUpperCase())}
            </h2>
          </Reveal>

          <div
            className={`${subStyles.areaOfferingsGrid} ${
              isSixCardGrid ? subStyles.areaOfferingsGridThree : ""
            }`}
          >
            {area.offerings.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className={subStyles.areaOfferingCard}
              >
                <div className={subStyles.areaOfferingMedia}>
                  <img
                    src={item.imageSrc}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                </div>
                <div className={subStyles.areaOfferingBody}>
                  <h3 className={subStyles.areaOfferingTitle}>{item.title}</h3>
                  <p className={subStyles.areaOfferingSub}>{item.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Dedicated Area-Specific News (Zero Homepage News Recycling!) */}
      {areaNewsBlock && <NewsGrid data={areaNewsBlock} />}

      {/* Global Get In Touch 3-Col Strip */}
      {homeData && !homeData.hiddenBlocks?.includes("contact") && <ContactCards data={homeData.contact} />}
    </NewFreshShell>
  );
}
