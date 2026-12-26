import { translate } from '@/lib/new-fresh/translate';
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getPublishedHomeData,
  getPublishedIndustry,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { globalSubNavLinks } from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../../new-fresh.module.css";
import subStyles from "../../subpages.module.css";
import { ContactCards } from "../../components/contact-cards";
import { ArrowRightIcon } from "../../components/icons";
import { NewFreshShell } from "../../components/page-shell";
import { Reveal } from "../../components/reveal";
import { StoriesGrid } from "../../components/stories-grid";
import { SubHeroVideo } from "../../components/sub-hero-video";
import { IndustrySolutionsTabs } from "./industry-tabs";
import { listAvailableCatalogueSkus } from "@/lib/cms/pim-bridge";

export const dynamic = "force-dynamic";

export default async function IndustryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const locale = await resolveNewFreshLocale(sp.lang);
  const ui = getNewFreshUiDict(locale);
  const [data, homeData] = await Promise.all([
    getPublishedIndustry(slug, locale),
    getPublishedHomeData(locale),
  ]);
  if (!data) notFound();
  const linked = data.linkedCatalogueSkus?.length ? (await listAvailableCatalogueSkus(locale)).filter(model => data.linkedCatalogueSkus?.includes(model.sku)) : [];

  const industryStoriesBlock = data.featuredStories
    ? {
        type: "articlespromo" as const,
        heading: data.featuredStories.heading,
        cta: {
          label: ui.viewAllStories,
          href: "/new/media",
        },
        featured: data.featuredStories.featured,
        secondary: data.featuredStories.secondary,
      }
    : null;

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: "HSM Global",
        sectionHref: "/new",
        links: globalSubNavLinks.map((item) => ({
          ...item,
          active: item.label === "Industries",
        })),
      }}
      breadcrumbs={[
        { label: "Home", href: "/new" },
        { label: "Industries", href: "/new/industries" },
        { label: data.name },
      ]}
    >
      {/* Industry Video / Photo Hero (1:1 Real ABB Sector Media) */}
      <section className={`${subStyles.subHero} ${subStyles.subHeroTall}`}>
        <SubHeroVideo
          videoSrc={data.heroVideo}
          posterSrc={data.heroImage}
          alt={data.name}
        />
        <div className={subStyles.subHeroScrim} />
        <div className={subStyles.subHeroContent}>
          <div className={styles.heroEyebrowDash} aria-hidden="true" />
          <p className={styles.heroEyebrow}>{ui.industryDetailEyebrow}</p>
          <h1 className={subStyles.subHeroTitle}>{data.name}</h1>
          <p className={subStyles.subHeroSubtitle}>{data.heroSubtitle}</p>
          <div className={subStyles.heroPillStrip}>
            <Link href={`/new/contact?industry=${encodeURIComponent(data.slug)}`} className={styles.pillPrimary}>
              <span>{ui.contactExpertCta}</span>
              <ArrowRightIcon size={18} />
            </Link>
            <Link href="/new/where-to-buy" className={styles.pillOutlineDark}>
              <span>{ui.findPartnerCta}</span>
              <ArrowRightIcon size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Editorial Challenge + Key Stats */}
      <section className={subStyles.splitIntroSection}>
        <div className={styles.container}>
          <div className={subStyles.splitIntroGrid}>
            <Reveal>
              <h2 className={styles.sectionH2}>{data.introHeading}</h2>
            </Reveal>
            <div className={subStyles.splitIntroBody}>
              <p>{data.introBody}</p>
            </div>
          </div>

          <div className={subStyles.statsRow}>
            {data.stats.map((stat) => (
              <div key={stat.label} className={subStyles.statCard}>
                <p className={subStyles.statValue}>{stat.value}</p>
                <p className={subStyles.statLabel}>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Column Rounded Value Pillars (ABB productbenefits / "YOUR SUCCESS WITH...") */}
      {data.pillars && data.pillars.length > 0 && (
        <section className={subStyles.pillarsSection}>
          <div className={styles.container}>
            <Reveal>
              <h2 className={styles.sectionH2}>
                {data.pillarsHeading ?? translate(locale, "YOUR SUCCESS IN {0}", data.name.toUpperCase())}
              </h2>
            </Reveal>
            <div className={subStyles.pillarsGrid}>
              {data.pillars.map((pillar) => (
                <article key={pillar.title} className={subStyles.pillarCard}>
                  <div className={subStyles.pillarCardContent}>
                    <div className={subStyles.pillarCardAccent} aria-hidden="true" />
                    <h3 className={subStyles.pillarCardTitle}>{pillar.title}</h3>
                    <p className={subStyles.pillarCardBody}>{pillar.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4-Card Sector Application Bento (ABB "FROM SOURCE TO RACK" / "EXPLORE SOLUTIONS") */}
      {data.bentoCards && data.bentoCards.length > 0 && (
        <section className={styles.industriesSection}>
          <div className={styles.container}>
            <Reveal>
              <h2 className={styles.sectionH2}>
                {data.solutionHeading ?? translate(locale, "{0} APPLICATIONS", data.name.toUpperCase())}
              </h2>
            </Reveal>
            <div className={subStyles.areaOfferingsGrid}>
              {data.bentoCards.map((card) => (
                <Link
                  key={card.title}
                  href={card.href === "/new/contact" ? `/new/contact?industry=${encodeURIComponent(data.slug)}` : card.href}
                  className={subStyles.areaOfferingCard}
                >
                  <div className={subStyles.areaOfferingMedia}>
                    <img
                      src={card.imageSrc}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </div>
                  <div className={subStyles.areaOfferingBody}>
                    <h3 className={subStyles.areaOfferingTitle}>{card.title}</h3>
                    <p className={subStyles.areaOfferingSub}>{card.subtitle}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Interactive Tabbed Solutions */}
      {data.solutionTabs.length > 0 && <IndustrySolutionsTabs data={data} locale={locale} />}

      {/* Industry-Specific 1+2 Customer Success Stories (when available) */}
      {industryStoriesBlock && <StoriesGrid data={industryStoriesBlock} />}
      {linked.length > 0 && <section className={subStyles.catalogueSection}>
        <div className={styles.container}>
          <h2 className={styles.sectionH2}>{locale === "zh" ? "相关型号" : translate(locale, "Related models")}</h2>
          <ul className={subStyles.searchResults}>{linked.map(model => <li key={model.sku}><Link href={model.href + "?lang=" + locale}>{model.model} · {model.name}</Link></li>)}</ul>
        </div>
      </section>}

      {/* Global Get In Touch 3-Col Strip */}
      {homeData && !homeData.hiddenBlocks?.includes("contact") && <ContactCards data={homeData.contact} industry={data.slug} />}
    </NewFreshShell>
  );
}
