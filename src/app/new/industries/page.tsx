import { translateLabels } from '@/lib/new-fresh/translate';
import { getPublication } from "@/lib/cms/publication";
import Link from "next/link";
import {
  getPublishedHomeData,
  getPublishedIndustryDirectory,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { globalSubNavLinks, industriesHubData } from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { ContactCards } from "../components/contact-cards";
import { EnterpriseCustomersStrip } from "../components/customers-strip";
import { ArrowRightIcon, IndustrySectorIcon } from "../components/icons";
import { NewsGrid } from "../components/news-grid";
import { NewFreshShell } from "../components/page-shell";
import { Reveal } from "../components/reveal";
import { SubHeroVideo } from "../components/sub-hero-video";

export const dynamic = "force-dynamic";

const ZH_INDUSTRY_HUB_NEWS_TEXT: Record<
  string,
  { category: string; title: string }
> = {
  "ind-news-1": {
    category: "化工试点",
    title: "8/15/30 点 Ex ia 本安防爆机泵健康试点，助化工厂告别抢修式非计划停机",
  },
  "ind-news-2": {
    category: "煤炭洗选",
    title: "HSM-WZ 分体高振型无线传感器进驻洗选煤厂，破解高频振动筛监测盲区",
  },
  "ind-news-3": {
    category: "电力辅机",
    title: "6–30 点无线免布线改造全覆盖循泵与风机盲区，无需改动主机 TSI 系统",
  },
  "ind-news-4": {
    category: "石油石化",
    title: "零开挖 Ex ia IIC T4 Ga 无线温振方案护航长周期炼化核心转动设备",
  },
  "ind-news-5": {
    category: "高压测温",
    title: "100 kV 绝缘荧光光纤测温精准守护高压开关柜与数据中心变压器热点",
  },
  "ind-news-6": {
    category: "AI 诊断",
    title: "HSM IEM-Cloud 融合 APEF 滤波与滚动轴承故障特征库，服务 80,000+ 工业机台",
  },
};

export default async function IndustriesHubPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const locale = await resolveNewFreshLocale(sp.lang);
  const ui = getNewFreshUiDict(locale);
  const [industryDirectory, homeData] = await Promise.all([
    getPublishedIndustryDirectory(locale),
    getPublishedHomeData(locale),
  ]);

  const { visible, routes } = await getPublication(locale);
  const storyHref = Object.keys(routes).find(path => path.startsWith("/new/stories/"));
  const localizedNews =
    locale === "zh"
      ? {
          ...industriesHubData.news,
          heading: "最新行业试点与工业落地动态",
          cta: {
            label: ui.viewAllNews,
            href: "/new/media",
          },
          items: industriesHubData.news.items.map((item) => {
            const zh = ZH_INDUSTRY_HUB_NEWS_TEXT[item.id];
            return zh ? { ...item, category: zh.category, title: zh.title } : item;
          }),
        }
      : translateLabels(industriesHubData.news, locale);

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: ui.brandShort,
        sectionHref: "/new",
        links: globalSubNavLinks.map((item) => ({
          ...item,
          active: item.label === "Industries",
        })),
      }}
      breadcrumbs={[
        { label: ui.home, href: "/new" },
        { label: ui.industries },
      ]}
    >
      {/* Industry Hub Hero */}
      <section className={subStyles.subHero}>
        <SubHeroVideo
          videoSrc="https://hsm-media.caraicrm.com/videos/vid-campaign-hero.mp4?v=2"
          posterSrc={industriesHubData.heroImage}
          alt={industriesHubData.heroAlt}
        />
        <div className={subStyles.subHeroScrim} />
        <div className={subStyles.subHeroContent}>
          <div className={styles.heroEyebrowDash} aria-hidden="true" />
          <p className={styles.heroEyebrow}>{ui.industryHeroEyebrow}</p>
          <h1 className={subStyles.subHeroTitle}>{ui.industryHeroTitle}</h1>
          <p className={subStyles.subHeroSubtitle}>{ui.industryHeroSub}</p>
          <div className={subStyles.heroPillStrip}>
            {storyHref && <Link
              href={storyHref}
              className={styles.pillPrimary}
            >
              <span>{ui.industryHeroCta}</span>
              <ArrowRightIcon size={18} />
            </Link>}
          </div>
        </div>
      </section>

      {/* 2-Column Editorial Intro */}
      <section className={subStyles.splitIntroSection}>
        <div className={styles.container}>
          <div className={subStyles.splitIntroGrid}>
            <Reveal>
              <h2 className={styles.sectionH2}>{ui.industryIntroH2}</h2>
            </Reveal>
            <div className={subStyles.splitIntroBody}>
              <p>{ui.industryIntroBody}</p>
              {storyHref && <Link
                href={storyHref}
                className={styles.pillOutlineLight}
              >
                <span>{ui.industryHeroCta}</span>
                <ArrowRightIcon size={18} />
              </Link>}
            </div>
          </div>
        </div>
      </section>

      {/* 6-Column Light-Gray Square Icon Grid */}
      <section className={subStyles.industryGridSection} aria-labelledby="nf-ind-grid-h2">
        <div className={styles.container}>
          <Reveal>
            <h2 id="nf-ind-grid-h2" className={styles.sectionH2}>
              {ui.industryGridH2}
            </h2>
            <h3 className={subStyles.industrySubHeading}>{ui.industryGridSub}</h3>
            <p className={styles.sectionLead}>{ui.industryGridLead}</p>
          </Reveal>

          <div className={subStyles.industryIconGrid}>
            {industryDirectory.map((sector) => (
              <Link
                key={sector.slug}
                href={`/new/industries/${sector.slug}`}
                className={subStyles.industryIconCard}
              >
                <IndustrySectorIcon slug={sector.slug} size={48} />
                <span className={subStyles.industryIconCardLabel}>{sector.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <EnterpriseCustomersStrip locale={locale} />
      <NewsGrid data={{ ...localizedNews, items: localizedNews.items.filter(item => visible(item.href)) }} />
      {homeData && !homeData.hiddenBlocks?.includes("contact") && <ContactCards data={homeData.contact} />}
    </NewFreshShell>
  );
}
