import { translate, translateLabels } from '@/lib/new-fresh/translate';
import { getPublication } from "@/lib/cms/publication";
import Link from "next/link";
import {
  getPublishedHomeData,
  getPublishedPressReleases,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import {
  globalSubNavLinks,
  certification,
  mediaHubData,
} from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { ArrowRightIcon } from "../components/icons";
import { NewFreshShell } from "../components/page-shell";
import { Reveal } from "../components/reveal";
import { StoriesGrid } from "../components/stories-grid";
import { MediaPressTabs } from "./media-tabs";

export const dynamic = "force-dynamic";

export default async function MediaHubPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const locale = await resolveNewFreshLocale(sp.lang);
  const { contact, visible } = await getPublication(locale);
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";
  const [pressItems, homeData] = await Promise.all([
    getPublishedPressReleases(locale),
    getPublishedHomeData(locale),
  ]);

  const contactsBlock = isZh
    ? {
        eyebrow: "商务与工程咨询专线",
        heading: "厦门原厂工程与媒体直连",
        body: `直接联系${contact.legalNameZh}，预约现场试点勘测、索取防爆合格证（${certification.certCode}）扫描件、定制量程或对接媒体采访。${contact.primaryNameZh}：${contact.primaryPhone} · ${contact.secondaryNameZh}：${contact.secondaryPhone}。`,
        ctaLabel: "联系厦门工程团队",
      }
    : { ...translateLabels(mediaHubData.mediaContacts, locale),
        body: translate(locale, "Contact {0} for pilot surveys, certificates and media inquiries. {1}: {2} · {3}: {4}.", contact.legalName, contact.primaryName, contact.primaryPhone, contact.secondaryName, contact.secondaryPhone),
      };

  const complianceBlock = isZh
    ? {
        eyebrow: "权威资质与质量体系",
        heading: "气尘双本安防爆、CE 与 ISO 9001 认证",
        body: `海思迈传感严格执行国家与国际标准，拥有 CQC 气尘双本安防爆合格证（${certification.certCode}，${certification.exMarking}）、欧盟 CE 认证、ISO 9001 质量管理体系认证、厦门市计量检定测试院检定证书及多项发明专利与软件著作权。`,
        ctaLabel: "查看 CQC 本安防爆认证动态",
      }
    : translateLabels(mediaHubData.annualReport, locale);

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: ui.brandShort,
        sectionHref: "/new",
        links: globalSubNavLinks.map((item) => ({
          ...item,
          active: item.label === "News & Media",
        })),
      }}
      breadcrumbs={[
        { label: ui.home, href: "/new" },
        { label: ui.newsMedia },
      ]}
    >
      {/* Newsroom Hero + 4-Pill CTA Strip */}
      <section className={subStyles.subHero}>
        <img
          src={mediaHubData.heroImage}
          alt={mediaHubData.heroAlt}
          className={subStyles.subHeroMedia}
          referrerPolicy="no-referrer"
        />
        <div className={subStyles.subHeroScrim} />
        <div className={subStyles.subHeroContent}>
          <div className={styles.heroEyebrowDash} aria-hidden="true" />
          <p className={styles.heroEyebrow}>{ui.mediaHeroEyebrow}</p>
          <h1 className={subStyles.subHeroTitle}>{ui.mediaHeroTitle}</h1>
          <div className={subStyles.heroPillStrip}>
            <Link href="#media-contacts" className={styles.pillPrimary}>
              <span>{ui.mediaContactsCta}</span>
              <ArrowRightIcon size={18} />
            </Link>
            <Link href="#annual-reporting" className={styles.pillPrimary}>
              <span>{ui.annualReportCta}</span>
              <ArrowRightIcon size={18} />
            </Link>
            <Link href="/new/contact" className={styles.pillPrimary}>
              <span>{ui.subscribePressCta}</span>
              <ArrowRightIcon size={18} />
            </Link>
            {pressItems.length > 0 && <Link href={"/new/news/" + pressItems[0].slug} className={styles.pillPrimary}>
              <span>{ui.latestReleaseCta}</span>
              <ArrowRightIcon size={18} />
            </Link>}
          </div>
        </div>
      </section>

      {/* Company / Products & Pilots / Certifications Tabbed Press Releases */}
      <MediaPressTabs items={pressItems} locale={locale} />

      {/* Latest Stories (Canonical 1+2 Grid) */}
      {homeData && !homeData.hiddenBlocks?.includes("stories") && <StoriesGrid data={homeData.stories} />}

      {/* Section 4: Engineering & Media Contacts 50/50 Split */}
      <section id="media-contacts" className={subStyles.mediaPromoBand}>
        <div className={styles.container}>
          <div className={subStyles.campaignPhotoSplit}>
            <div className={subStyles.campaignPhotoWrap}>
              <img
                src={mediaHubData.mediaContacts.imageSrc}
                alt={mediaHubData.mediaContacts.imageAlt}
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
            <div className={subStyles.splitIntroBody}>
              <p className={styles.storyMeta}>{contactsBlock.eyebrow}</p>
              <Reveal>
                <h2 className={styles.sectionH2}>{contactsBlock.heading}</h2>
              </Reveal>
              <p>{contactsBlock.body}</p>
              <Link
                href={mediaHubData.mediaContacts.ctaHref}
                className={styles.pillPrimary}
              >
                <span>{contactsBlock.ctaLabel}</span>
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Certifications & Quality 50/50 Split */}
      <section
        id="annual-reporting"
        className={`${subStyles.mediaPromoBand} ${subStyles.mediaPromoBandAlt}`}
      >
        <div className={styles.container}>
          <div className={subStyles.campaignPhotoSplitReverse}>
            <div className={subStyles.splitIntroBody}>
              <p className={styles.storyMeta}>{complianceBlock.eyebrow}</p>
              <Reveal>
                <h2 className={styles.sectionH2}>{complianceBlock.heading}</h2>
              </Reveal>
              <p>{complianceBlock.body}</p>
              {visible(mediaHubData.annualReport.ctaHref) && <Link
                href={mediaHubData.annualReport.ctaHref}
                className={styles.pillOutlineLight}
              >
                <span>{complianceBlock.ctaLabel}</span>
                <ArrowRightIcon size={18} />
              </Link>}
            </div>
            <div className={subStyles.campaignPhotoWrap}>
              <img
                src={mediaHubData.annualReport.imageSrc}
                alt={mediaHubData.annualReport.imageAlt}
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>
    </NewFreshShell>
  );
}
