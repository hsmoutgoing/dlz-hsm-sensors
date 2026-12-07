"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CmsCampaignPayload, CmsSiteLocale } from "@/lib/cms/types";
import { outrunCampaignData as defaultOutrunData } from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import {
  ArrowRightIcon,
  CloseIcon,
  PauseIcon,
  PlayIcon,
} from "../components/icons";
import { Reveal } from "../components/reveal";
import { SlidingTabs } from "../components/sliding-tabs";

export function OutrunExperience({
  data,
  locale = "en",
}: {
  data?: CmsCampaignPayload;
  locale?: CmsSiteLocale;
}) {
  const ui = getNewFreshUiDict(locale);
  const campaign: CmsCampaignPayload = data
    ? {
        ...defaultOutrunData,
        ...data,
        quoteSection: data.quoteSection ?? defaultOutrunData.quoteSection,
        heroVideoSpotlight:
          data.heroVideoSpotlight ?? defaultOutrunData.heroVideoSpotlight,
        skiesSplit: data.skiesSplit ?? defaultOutrunData.skiesSplit,
        bottomBanner: data.bottomBanner ?? defaultOutrunData.bottomBanner,
        followSection: data.followSection ?? defaultOutrunData.followSection,
        tabs: data.tabs.map((tab, i) => ({
          ...tab,
          stories: tab.stories ?? defaultOutrunData.tabs[i]?.stories,
        })),
      }
    : defaultOutrunData;

  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeTabId, setActiveTabId] = useState<string>(
    campaign.tabs[0]?.id ?? "",
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const [filmOpen, setFilmOpen] = useState(false);

  const tabs = useMemo(
    () => campaign.tabs.map((t) => ({ id: t.id, label: t.label })),
    [campaign.tabs],
  );

  const activeTab =
    campaign.tabs.find((t) => t.id === activeTabId) ?? campaign.tabs[0];

  useEffect(() => {
    campaign.tabs.forEach((tab) => {
      const urls = tab.stories
        ? tab.stories.map((s) => s.imageSrc)
        : [tab.imageSrc];
      urls.forEach((src) => {
        const img = new window.Image();
        img.referrerPolicy = "no-referrer";
        img.src = src;
      });
    });
  }, [campaign.tabs]);

  useEffect(() => {
    if (!filmOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFilmOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [filmOpen]);

  function toggleHeroVideo() {
    const v = heroVideoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }

  const activeStories = activeTab?.stories ?? [];
  const leadStory = activeStories[0];
  const stackStories = activeStories.slice(1, 3);

  return (
    <>
      {/* 1. Full-Bleed Campaign Video Hero */}
      <section className={styles.hero} aria-label="Engineered to Outrun campaign">
        <video
          ref={heroVideoRef}
          className={styles.heroVideo}
          autoPlay
          muted
          loop
          playsInline
          poster={campaign.heroPoster}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        >
          <source src={campaign.videoSrc} type="video/mp4" />
        </video>
        <div className={styles.heroScrim} />
        <div className={styles.heroContentWrap}>
          <div className={styles.heroCopy}>
            <div className={styles.heroEyebrowDash} aria-hidden="true" />
            <p className={styles.heroEyebrow}>{campaign.eyebrow}</p>
            <h1 className={`${styles.displayH1} ${styles.heroTitle}`}>
              {campaign.headline}
            </h1>
            <p className={styles.heroSubtitle}>{campaign.subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          className={styles.heroPlayToggle}
          onClick={toggleHeroVideo}
          aria-label={isPlaying ? "Pause campaign video" : "Play campaign video"}
        >
          {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
        </button>
      </section>

      {/* 2. Quote Split: Left 4:3 Portrait / Right Bold Uppercase Quote */}
      {campaign.quoteSection && (
        <section className={subStyles.campaignQuoteBand}>
          <div className={styles.container}>
            <div className={subStyles.campaignQuoteGrid}>
              <div className={subStyles.campaignPortraitWrap}>
                <img
                  src={campaign.quoteSection.imageSrc}
                  alt={campaign.quoteSection.imageAlt}
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className={subStyles.splitIntroBody}>
                <Reveal>
                  <blockquote className={subStyles.campaignQuoteText}>
                    {campaign.quoteSection.quote}
                  </blockquote>
                </Reveal>
                <p className={subStyles.campaignQuoteAttr}>
                  {campaign.quoteSection.attribution}
                </p>
                <Link
                  href={campaign.quoteSection.ctaHref}
                  className={styles.pillOutlineLight}
                >
                  <span>{campaign.quoteSection.ctaLabel}</span>
                  <ArrowRightIcon size={18} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Centered Full-Width Video Player Spotlight */}
      {campaign.heroVideoSpotlight && (
        <section
          className={subStyles.campaignVideoSpotlightBand}
          aria-label="Chief Outrun Officer hero film"
        >
          <div className={styles.container}>
            <button
              type="button"
              className={subStyles.videoSpotlightTrigger}
              onClick={() => setFilmOpen(true)}
              aria-label={campaign.heroVideoSpotlight.title}
            >
              <img
                src={campaign.heroVideoSpotlight.posterSrc}
                alt={campaign.heroVideoSpotlight.title}
                referrerPolicy="no-referrer"
              />
              <span className={subStyles.videoSpotlightScrim}>
                <span className={subStyles.videoPlayCircle}>
                  <PlayIcon size={28} />
                </span>
                <span className={subStyles.videoSpotlightCaption}>
                  {campaign.heroVideoSpotlight.title}
                </span>
              </span>
            </button>
          </div>
        </section>
      )}

      {/* 4. Split Story: Left Text / Right Photo ("LIGHTING UP THE SKIES") */}
      {campaign.skiesSplit && (
        <section className={subStyles.campaignFeatureBand}>
          <div className={styles.container}>
            <div className={subStyles.campaignPhotoSplitReverse}>
              <div className={subStyles.splitIntroBody}>
                <p className={styles.storyMeta}>{ui.campaignGlobalEyebrow}</p>
                <Reveal>
                  <h2 className={styles.sectionH2}>
                    {campaign.skiesSplit.heading}
                  </h2>
                </Reveal>
                <p>{campaign.skiesSplit.body}</p>
                <Link
                  href={campaign.skiesSplit.ctaHref}
                  className={styles.pillOutlineLight}
                >
                  <span>{campaign.skiesSplit.ctaLabel}</span>
                  <ArrowRightIcon size={18} />
                </Link>
              </div>
              <div className={subStyles.campaignPhotoWrap}>
                <img
                  src={campaign.skiesSplit.imageSrc}
                  alt={campaign.skiesSplit.imageAlt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. Split Story: Left 16:9 Formula E Image / Right Text */}
      <section
        className={subStyles.campaignFeatureBand}
        style={{ background: "#f5f5f5" }}
      >
        <div className={styles.container}>
          <div className={subStyles.campaignPhotoSplit}>
            <div className={subStyles.campaignPhotoWrap}>
              <img
                src={campaign.featureBanner.imageSrc}
                alt={campaign.featureBanner.heading}
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
            <div className={subStyles.splitIntroBody}>
              <p className={styles.storyMeta}>
                {campaign.featureBanner.eyebrow}
              </p>
              <Reveal>
                <h2 className={styles.sectionH2}>
                  {campaign.featureBanner.heading}
                </h2>
              </Reveal>
              <p>{campaign.featureBanner.body}</p>
              <Link
                href={campaign.featureBanner.ctaHref}
                className={styles.pillPrimary}
              >
                <span>{campaign.featureBanner.ctaLabel}</span>
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6 & 7. Manifesto Editorial CTA + 4-Tab Asymmetric 1+2 Bento Showcase */}
      <section className={subStyles.manifestoBand}>
        <div className={styles.container}>
          <div className={subStyles.splitIntroGrid}>
            <Reveal>
              <h2 className={styles.sectionH2}>{campaign.manifesto.heading}</h2>
            </Reveal>
            <div className={subStyles.splitIntroBody}>
              <p>{campaign.manifesto.body}</p>
              <button
                type="button"
                className={styles.pillPrimary}
                onClick={() => setFilmOpen(true)}
              >
                <span>{campaign.manifesto.ctaLabel}</span>
                <ArrowRightIcon size={18} />
              </button>
            </div>
          </div>

          <SlidingTabs
            tabs={tabs}
            activeId={activeTab.id}
            onChange={(nextId, dir) => {
              setDirection(dir);
              setActiveTabId(nextId);
            }}
            ariaLabel="Industries mission pillars"
          />

          {leadStory && stackStories.length > 0 ? (
            <div
              key={activeTab.id}
              className={`${subStyles.campaignBentoGrid} ${
                direction >= 0
                  ? subStyles.tabPanelEnterRight
                  : subStyles.tabPanelEnterLeft
              }`}
              role="tabpanel"
            >
              <Link href={leadStory.href} className={subStyles.campaignBentoLead}>
                <div className={subStyles.campaignBentoLeadMedia}>
                  <img
                    src={leadStory.imageSrc}
                    alt={leadStory.title}
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className={subStyles.campaignBentoLeadBody}>
                  <p className={styles.storyMeta}>{leadStory.meta}</p>
                  <h3 className={styles.cardH3}>{leadStory.title}</h3>
                  <p className={styles.storyExcerpt}>{leadStory.excerpt}</p>
                </div>
              </Link>

              <div className={subStyles.campaignBentoStack}>
                {stackStories.map((story) => (
                  <Link
                    key={story.title}
                    href={story.href}
                    className={subStyles.campaignBentoMini}
                  >
                    <div className={subStyles.campaignBentoMiniMedia}>
                      <img
                        src={story.imageSrc}
                        alt={story.title}
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <p className={styles.storyMeta}>{story.meta}</p>
                      <h3 className={styles.newsTitle} style={{ margin: 0 }}>
                        {story.title}
                      </h3>
                      <p className={styles.storyExcerpt} style={{ margin: 0 }}>
                        {story.excerpt}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div
              key={activeTab.id}
              className={`${subStyles.horizontalTabPanel} ${
                direction >= 0
                  ? subStyles.tabPanelEnterRight
                  : subStyles.tabPanelEnterLeft
              }`}
              role="tabpanel"
            >
              <div className={subStyles.campaignPhotoWrap}>
                <img
                  src={activeTab.imageSrc}
                  alt={activeTab.title}
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className={subStyles.splitIntroBody}>
                <h3 className={styles.cardH3}>{activeTab.title}</h3>
                <p>{activeTab.body}</p>
                <Link href={activeTab.ctaHref} className={styles.pillOutlineLight}>
                  <span>{activeTab.ctaLabel}</span>
                  <ArrowRightIcon size={18} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 8. Full-Width Dark CTA Banner ("STAY AHEAD IN INNOVATION & TECHNOLOGY") */}
      {campaign.bottomBanner && (
        <section className={subStyles.darkPromoBanner}>
          <img
            src={campaign.bottomBanner.imageSrc}
            alt={campaign.bottomBanner.heading}
            className={subStyles.darkPromoBannerImg}
            referrerPolicy="no-referrer"
            loading="lazy"
          />
          <div className={subStyles.darkPromoBannerScrim} />
          <div className={styles.container}>
            <div className={subStyles.darkPromoBannerContent}>
              <div className={styles.heroEyebrowDash} aria-hidden="true" />
              <h2 className={styles.sectionH2} style={{ color: "#ffffff" }}>
                {campaign.bottomBanner.heading}
              </h2>
              <p style={{ color: "rgba(255,255,255,0.9)", fontSize: 16, lineHeight: "26px" }}>
                {campaign.bottomBanner.body}
              </p>
              <Link
                href={campaign.bottomBanner.ctaHref}
                className={styles.pillPrimary}
              >
                <span>{campaign.bottomBanner.ctaLabel}</span>
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 9. Follow Us Split Card */}
      {campaign.followSection && (
        <section className={subStyles.campaignFollowBand}>
          <div className={styles.container}>
            <div className={subStyles.campaignPhotoSplitReverse}>
              <div className={subStyles.splitIntroBody}>
                <h2 className={styles.sectionH2}>
                  {campaign.followSection.heading}
                </h2>
                <p>{campaign.followSection.body}</p>
                <div className={subStyles.socialPillRow}>
                  <Link href="/new/media" className={styles.pillOutlineLight}>
                    <span>{ui.campaignFollowNewsroom}</span>
                  </Link>
                  <Link href="/new/stories/workforce-for-energy-resilience" className={styles.pillOutlineLight}>
                    <span>{ui.campaignFollowStories}</span>
                  </Link>
                  <Link href="/new/contact" className={styles.pillOutlineLight}>
                    <span>{ui.campaignFollowContact}</span>
                  </Link>
                </div>
              </div>
              <div className={subStyles.campaignPortraitWrap}>
                <img
                  src={campaign.followSection.imageSrc}
                  alt={campaign.followSection.imageAlt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Campaign / Manifesto Film Modal */}
      {filmOpen && (
        <div
          className={subStyles.videoModalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Campaign film player"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFilmOpen(false);
          }}
        >
          <div className={subStyles.videoModalBox}>
            <button
              type="button"
              className={subStyles.videoModalClose}
              aria-label="Close video player"
              onClick={() => setFilmOpen(false)}
            >
              <CloseIcon size={20} />
            </button>
            <video
              controls
              autoPlay
              playsInline
              style={{
                width: "100%",
                display: "block",
                aspectRatio: "16 / 9",
              }}
              poster={campaign.heroVideoSpotlight?.posterSrc ?? campaign.heroPoster}
            >
              <source
                src={campaign.heroVideoSpotlight?.videoSrc ?? campaign.videoSrc}
                type="video/mp4"
              />
            </video>
          </div>
        </div>
      )}
    </>
  );
}
