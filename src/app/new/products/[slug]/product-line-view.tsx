"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CmsSiteLocale, HydratedProductLineData } from "@/lib/cms/types";
import type {
  ProductDownloadDoc,
  ProductLineData,
} from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../../new-fresh.module.css";
import subStyles from "../../subpages.module.css";
import {
  ArrowRightIcon,
  DownloadIcon,
  ExternalLinkIcon,
  PauseIcon,
  PlayIcon,
} from "../../components/icons";

const ANCHOR_TAB_IDS = [
  "overview",
  "benefits",
  "gallery",
  "technical-data",
  "related-content",
  "related-offering",
  "videos",
  "downloads",
  "next-steps",
] as const;

type FilterKey = "all" | "popular" | ProductDownloadDoc["category"];

export function ProductLineView({
  product,
  locale = "en",
}: {
  product: ProductLineData | HydratedProductLineData;
  locale?: CmsSiteLocale;
}) {
  const ui = getNewFreshUiDict(locale);
  const anchorTabs = useMemo(
    () => [
      { id: "overview", label: ui.productTabs.overview },
      { id: "benefits", label: ui.productTabs.benefits },
      { id: "gallery", label: ui.productTabs.gallery },
      { id: "technical-data", label: ui.productTabs.technicalData },
      { id: "related-content", label: ui.productTabs.relatedContent },
      { id: "related-offering", label: ui.productTabs.relatedOffering },
      { id: "videos", label: ui.productTabs.videos },
      { id: "downloads", label: ui.productTabs.downloads },
      { id: "next-steps", label: ui.productTabs.nextSteps },
    ],
    [ui.productTabs],
  );
  const linkedModels: HydratedProductLineData["linkedModels"] =
    "linkedModels" in product && Array.isArray(product.linkedModels)
      ? product.linkedModels
      : [];
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeAnchor, setActiveAnchor] = useState<string>("overview");
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [downloadFilter, setDownloadFilter] = useState<FilterKey>("popular");
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  // ABB InPageNavigation.js: ONE single shared vertical indicator moved via GPU transform
  // + scrollspy lock (1600ms) while smooth-scrolling so the bar never jitters across intermediate sections
  const railListRef = useRef<HTMLUListElement>(null);
  const railBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const railHasMeasured = useRef(false);
  const scrollLockUntilRef = useRef(0);

  const [railMarker, setRailMarker] = useState<{
    top: number;
    height: number;
    left: number;
    width: number;
    isHorizontal: boolean;
    ready: boolean;
    animate: boolean;
  }>({
    top: 0,
    height: 0,
    left: 0,
    width: 0,
    isHorizontal: false,
    ready: false,
    animate: false,
  });

  const measureRail = useCallback(
    (animate: boolean) => {
      const list = railListRef.current;
      const btn = railBtnRefs.current[activeAnchor];
      if (!list || !btn) return;
      const listRect = list.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      const isHorizontal = window.innerWidth <= 1023;
      setRailMarker({
        top: btnRect.top - listRect.top + 4,
        height: Math.max(20, btnRect.height - 8),
        left: btnRect.left - listRect.left,
        width: btnRect.width,
        isHorizontal,
        ready: btnRect.height > 0,
        animate,
      });
    },
    [activeAnchor],
  );

  useLayoutEffect(() => {
    measureRail(railHasMeasured.current);
    railHasMeasured.current = true;
  }, [measureRail]);

  useEffect(() => {
    const list = railListRef.current;
    if (!list) return;
    const ro = new ResizeObserver(() => measureRail(false));
    ro.observe(list);
    return () => ro.disconnect();
  }, [measureRail]);

  // Passive Scrollspy with ABB-style click lock
  useEffect(() => {
    const elements = ANCHOR_TAB_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < scrollLockUntilRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveAnchor(visible[0].target.id);
        }
      },
      { rootMargin: "-170px 0px -55% 0px", threshold: 0.05 },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const filterCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: product.downloads.length,
      popular: product.downloads.filter((d) => d.popular).length,
      Brochure: 0,
      Certificate: 0,
      "Data sheet": 0,
      Manual: 0,
      Drawing: 0,
    };
    for (const doc of product.downloads) {
      counts[doc.category] = (counts[doc.category] ?? 0) + 1;
    }
    return counts;
  }, [product.downloads]);

  const filteredDownloads = useMemo(() => {
    if (downloadFilter === "all") return product.downloads;
    if (downloadFilter === "popular") {
      return product.downloads.filter((doc) => doc.popular);
    }
    return product.downloads.filter((doc) => doc.category === downloadFilter);
  }, [downloadFilter, product.downloads]);

  const allFilterOptions: { key: FilterKey; label: string }[] = [
    { key: "all", label: `${ui.downloadFilterAll} (${filterCounts.all})` },
    { key: "popular", label: `${ui.downloadFilterPopular} (${filterCounts.popular})` },
    { key: "Brochure", label: `${ui.downloadCategories.Brochure ?? "Brochure"} (${filterCounts.Brochure})` },
    { key: "Certificate", label: `${ui.downloadCategories.Certificate ?? "Certificate"} (${filterCounts.Certificate})` },
    { key: "Data sheet", label: `${ui.downloadCategories["Data sheet"] ?? "Data sheet"} (${filterCounts["Data sheet"]})` },
    { key: "Manual", label: `${ui.downloadCategories.Manual ?? "Manual"} (${filterCounts.Manual})` },
    { key: "Drawing", label: `${ui.downloadCategories.Drawing ?? "Drawing"} (${filterCounts.Drawing})` },
  ];
  const filterOptions = allFilterOptions.filter(
    (opt) => opt.key === "all" || filterCounts[opt.key] > 0,
  );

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

  function jumpToSection(id: string) {
    // Lock passive scrollspy for 1600ms (interruptible on every new click)
    scrollLockUntilRef.current = Date.now() + 1600;
    setActiveAnchor(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const activePhoto = product.gallery[galleryIndex] ?? product.gallery[0];

  return (
    <>
      {/* Product Video Hero */}
      <section className={`${subStyles.subHero} ${subStyles.subHeroTall}`}>
        <video
          ref={heroVideoRef}
          className={subStyles.subHeroMedia}
          autoPlay
          muted
          loop
          playsInline
          poster={product.heroPoster}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        >
          <source src={product.videoSrc} type="video/mp4" />
        </video>
        <div className={subStyles.subHeroScrim} />
        <div className={subStyles.subHeroContent}>
          <div className={styles.heroEyebrowDash} aria-hidden="true" />
          <p className={styles.heroEyebrow}>{product.areaName.toUpperCase()}</p>
          <h1 className={subStyles.subHeroTitle}>{product.heroTitle}</h1>
          <p className={subStyles.subHeroSubtitle}>{product.heroTagline}</p>
          <div className={subStyles.heroPillStrip}>
            <Link href="/new/contact" className={styles.pillPrimary}>
              <span>{ui.getInTouchCta}</span>
              <ArrowRightIcon size={18} />
            </Link>
          </div>
        </div>
        <button
          type="button"
          className={styles.heroPlayToggle}
          onClick={toggleHeroVideo}
          aria-label={isPlaying ? "Pause product video" : "Play product video"}
        >
          {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
        </button>
      </section>

      {/* Main 2-Column Product Layout: Shared-Indicator 9-Tab Vertical Rail + 9 Sections */}
      <section className={subStyles.productBodySection}>
        <div className={styles.container}>
          <div className={subStyles.productLayoutGrid}>
            <aside
              className={subStyles.productAnchorRail}
              aria-label="Product sections"
            >
              <ul ref={railListRef} className={subStyles.productAnchorList}>
                {anchorTabs.map((tab) => {
                  const isActive = activeAnchor === tab.id;
                  return (
                    <li key={tab.id}>
                      <button
                        ref={(el) => {
                          railBtnRefs.current[tab.id] = el;
                        }}
                        type="button"
                        className={`${subStyles.productAnchorBtn} ${
                          isActive ? subStyles.productAnchorBtnActive : ""
                        }`}
                        aria-current={isActive ? "location" : undefined}
                        onClick={() => jumpToSection(tab.id)}
                      >
                        {tab.label}
                      </button>
                    </li>
                  );
                })}

                {/* Single shared GPU gliding indicator (ABB 4px vertical rail) */}
                <span
                  aria-hidden="true"
                  className={`${
                    railMarker.isHorizontal
                      ? subStyles.productRailIndicatorHoriz
                      : subStyles.productRailIndicator
                  } ${
                    railMarker.animate
                      ? subStyles.productRailIndicatorAnimated
                      : ""
                  }`}
                  style={{
                    opacity: railMarker.ready ? 1 : 0,
                    transform: railMarker.isHorizontal
                      ? `translate3d(${railMarker.left}px, 0, 0) scaleX(${railMarker.width})`
                      : `translate3d(0, ${railMarker.top}px, 0) scaleY(${railMarker.height})`,
                  }}
                />
              </ul>
            </aside>

            <div className={subStyles.productSectionsStack}>
              {/* 1. Overview (Real ABB 50/50 Studio Split + Secondary Feature Highlight) */}
              <div id="overview" className={subStyles.productAnchorSection}>
                <h2 className={styles.sectionH2}>{product.overviewHeading}</h2>
                {product.overviewImage ? (
                  <div className={subStyles.productOverviewSplit}>
                    <div className={subStyles.productProse} style={{ marginTop: 0 }}>
                      {product.overviewParagraphs.map((para) => (
                        <p key={para}>{para}</p>
                      ))}
                    </div>
                    <div className={subStyles.productStudioBox}>
                      <img
                        src={product.overviewImage}
                        alt={product.overviewImageAlt ?? product.shortTitle}
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                ) : (
                  <div className={subStyles.productProse}>
                    {product.overviewParagraphs.map((para) => (
                      <p key={para}>{para}</p>
                    ))}
                  </div>
                )}

                {product.secondaryHighlight && (
                  <div className={subStyles.productSecondaryHighlight}>
                    <div className={subStyles.splitIntroBody}>
                      <h3 className={styles.cardH3}>
                        {product.secondaryHighlight.heading}
                      </h3>
                      <p>{product.secondaryHighlight.body}</p>
                    </div>
                    <div className={subStyles.productSecondaryMedia}>
                      <img
                        src={product.secondaryHighlight.imageSrc}
                        alt={product.secondaryHighlight.imageAlt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Benefits */}
              <div id="benefits" className={subStyles.productAnchorSection}>
                <h2 className={styles.sectionH2}>{ui.keyBenefitsH2}</h2>
                <div className={subStyles.benefitsGrid}>
                  {product.benefits.map((b) => (
                    <div key={b.title} className={subStyles.benefitCard}>
                      <h3 className={subStyles.benefitTitle}>{b.title}</h3>
                      <p className={subStyles.benefitBody}>{b.body}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Image Gallery */}
              <div id="gallery" className={subStyles.productAnchorSection}>
                <h2 className={styles.sectionH2}>{ui.imageGalleryH2}</h2>
                {activePhoto && (
                  <>
                    <div className={subStyles.galleryMain}>
                      <img
                        key={activePhoto.src}
                        src={activePhoto.src}
                        alt={activePhoto.alt}
                        className={subStyles.galleryFadeImg}
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <p
                      style={{
                        marginTop: 12,
                        fontSize: 13,
                        color: "var(--nf-gray-600)",
                      }}
                    >
                      {activePhoto.caption}
                    </p>
                  </>
                )}
                <div
                  className={subStyles.galleryThumbs}
                  style={
                    product.gallery.length >= 5
                      ? { gridTemplateColumns: `repeat(${product.gallery.length}, minmax(0, 1fr))` }
                      : undefined
                  }
                >
                  {product.gallery.map((photo, idx) => (
                    <button
                      key={photo.src}
                      type="button"
                      aria-label={`View gallery image ${idx + 1}`}
                      className={`${subStyles.galleryThumbBtn} ${
                        idx === galleryIndex ? subStyles.galleryThumbBtnActive : ""
                      }`}
                      onClick={() => setGalleryIndex(idx)}
                    >
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        referrerPolicy="no-referrer"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Technical Data */}
              <div id="technical-data" className={subStyles.productAnchorSection}>
                <h2 className={styles.sectionH2}>{ui.technicalDataH2}</h2>
                <div className={subStyles.specTableWrap}>
                  <table className={subStyles.specTable}>
                    <thead>
                      <tr>
                        {product.specHeaders.map((header) => (
                          <th key={header} scope="col">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {product.specRows.map((row) => (
                        <tr key={row.label}>
                          <th scope="row">{row.label}</th>
                          {row.values.map((val, idx) => (
                            <td key={`${row.label}-${idx}`}>{val}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {linkedModels.length > 0 && (
                  <div style={{ marginTop: 32 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        marginBottom: 14,
                        flexWrap: "wrap",
                      }}
                    >
                      <h3 className={styles.cardH3} style={{ margin: 0 }}>
                        {ui.connectedModelsTitle}
                      </h3>
                      <span
                        style={{
                          fontSize: 12,
                          color: "var(--nf-blue)",
                          background: "var(--nf-blue-tint)",
                          padding: "4px 10px",
                          borderRadius: 999,
                          fontWeight: 600,
                        }}
                      >
                        {`${ui.syncedCatalogueBadge} (${linkedModels.length} SKUs)`}
                      </span>
                    </div>

                    <div className={subStyles.benefitsGrid}>
                      {linkedModels.map((sku) => (
                        <Link
                          key={sku.sku}
                          href={sku.href}
                          className={subStyles.benefitCard}
                          style={{ textDecoration: "none", display: "block" }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 12,
                              marginBottom: 10,
                            }}
                          >
                            <img
                              src={sku.image}
                              alt={sku.name}
                              style={{
                                width: 52,
                                height: 52,
                                objectFit: "contain",
                                borderRadius: 6,
                                background: "#ffffff",
                                border: "1px solid var(--nf-gray-200)",
                                padding: 4,
                              }}
                            />
                            <div>
                              <div
                                style={{
                                  fontSize: 12,
                                  fontWeight: 700,
                                  color: "var(--nf-blue)",
                                  letterSpacing: "0.04em",
                                }}
                              >
                                {sku.model} · {sku.category.toUpperCase()}
                              </div>
                              <div
                                style={{
                                  fontSize: 15,
                                  fontWeight: 600,
                                  color: "var(--nf-ink)",
                                }}
                              >
                                {sku.name}
                              </div>
                            </div>
                          </div>
                          <p style={{ margin: "0 0 10px", fontSize: 13 }}>
                            {sku.summary}
                          </p>
                          {sku.specGroups[0]?.rows.slice(0, 3).map((r) => (
                            <div
                              key={r.label}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: 10,
                                fontSize: 12,
                                padding: "4px 0",
                                borderTop: "1px solid var(--nf-gray-200)",
                              }}
                            >
                              <span style={{ color: "var(--nf-gray-600)" }}>
                                {r.label}
                              </span>
                              <strong style={{ color: "var(--nf-ink)" }}>
                                {r.value}
                              </strong>
                            </div>
                          ))}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Related Content */}
              <div
                id="related-content"
                className={subStyles.productAnchorSection}
              >
                <h2 className={styles.sectionH2}>{ui.relatedContentH2}</h2>
                <div className={subStyles.benefitsGrid}>
                  {product.relatedContent.map((item) => (
                    <Link
                      key={item.title}
                      href={item.href}
                      className={styles.newsCard}
                    >
                      <div className={styles.newsThumbWrap}>
                        <img
                          src={item.imageSrc}
                          alt={item.title}
                          className={styles.newsThumbImg}
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <p className={styles.newsCategory}>{item.meta}</p>
                      <h3 className={styles.newsTitle}>{item.title}</h3>
                    </Link>
                  ))}
                </div>
              </div>

              {/* 6. Related Offering */}
              <div
                id="related-offering"
                className={subStyles.productAnchorSection}
              >
                <h2 className={styles.sectionH2}>{ui.relatedOfferingH2}</h2>
                <div className={subStyles.benefitsGrid}>
                  {product.relatedOfferings.map((item) => (
                    <Link
                      key={item.title}
                      href={item.href}
                      className={styles.newsCard}
                    >
                      <div className={styles.newsThumbWrap}>
                        <img
                          src={item.imageSrc}
                          alt={item.title}
                          className={styles.newsThumbImg}
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <h3 className={styles.newsTitle} style={{ marginTop: 14 }}>
                        {item.title}
                      </h3>
                      <p className={styles.storyExcerpt} style={{ marginTop: 6 }}>
                        {item.subtitle}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>

              {/* 7. Videos */}
              <div id="videos" className={subStyles.productAnchorSection}>
                <h2 className={styles.sectionH2}>{ui.videosH2}</h2>
                <div style={{ marginTop: 24 }}>
                  <video
                    controls
                    playsInline
                    poster={product.heroPoster}
                    style={{
                      width: "100%",
                      aspectRatio: "16 / 9",
                      background: "#0d131b",
                      display: "block",
                    }}
                  >
                    <source src={product.videoSrc} type="video/mp4" />
                  </video>
                  <h3 className={styles.cardH3} style={{ marginTop: 18 }}>
                    {product.videoTitle}
                  </h3>
                  <p className={styles.sectionLead} style={{ marginTop: 8 }}>
                    {product.videoDescription}
                  </p>
                </div>
              </div>

              {/* 8. Downloads (2-Pane ABB Library Widget) */}
              <div id="downloads" className={subStyles.productAnchorSection}>
                <h2 className={styles.sectionH2}>{ui.downloadsH2}</h2>

                <div className={subStyles.downloadsWidgetGrid}>
                  <div>
                    <div
                      className={subStyles.downloadsFilterPane}
                      role="tablist"
                      aria-label="Document categories"
                    >
                      {filterOptions.map((opt) => {
                        const isActive = downloadFilter === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            className={`${subStyles.downloadsFilterBtn} ${
                              isActive ? subStyles.downloadsFilterBtnActive : ""
                            }`}
                            onClick={() => setDownloadFilter(opt.key)}
                          >
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className={subStyles.downloadsLoginNote}>
                      {ui.downloadsNotLoggedIn}{" "}
                      <Link
                        href="/new/contact"
                        className={subStyles.downloadsLoginLink}
                      >
                        {ui.downloadsLogin}
                      </Link>
                    </p>
                  </div>

                  <div
                    key={downloadFilter}
                    className={`${subStyles.downloadsListPane} ${subStyles.tabPanelEnterRight}`}
                    role="tabpanel"
                  >
                    {filteredDownloads.map((doc) => {
                      const isExpanded = Boolean(expandedDocs[doc.id]);
                      const isJustClicked = downloadedId === doc.id;
                      return (
                        <div key={doc.id} className={subStyles.downloadRow}>
                          <div className={subStyles.downloadThumb}>
                            {doc.thumbSrc ? (
                              <img
                                src={doc.thumbSrc}
                                alt=""
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <span>{doc.format}</span>
                            )}
                          </div>

                          <div>
                            <h3 className={subStyles.downloadTitle}>
                              {doc.title}
                            </h3>
                            <p className={subStyles.downloadSummary}>
                              {ui.downloadSummaryPrefix}
                              {isExpanded || doc.summary.length <= 88
                                ? doc.summary
                                : `${doc.summary.slice(0, 88)}... `}
                              {doc.summary.length > 88 && (
                                <button
                                  type="button"
                                  style={{
                                    fontWeight: 600,
                                    color: "var(--nf-ink)",
                                    marginLeft: 4,
                                  }}
                                  onClick={() =>
                                    setExpandedDocs((prev) => ({
                                      ...prev,
                                      [doc.id]: !prev[doc.id],
                                    }))
                                  }
                                >
                                  {isExpanded ? ui.showLess : ui.showMore}
                                </button>
                              )}
                            </p>
                            <p className={subStyles.downloadMeta}>
                              {ui.downloadCategories[doc.category] ?? doc.category} · {doc.language} · {doc.date} ·{" "}
                              {doc.size}
                            </p>
                          </div>

                          <button
                            type="button"
                            className={subStyles.downloadAction}
                            onClick={() => {
                              setDownloadedId(doc.id);
                              setTimeout(() => setDownloadedId(null), 1800);
                            }}
                          >
                            <DownloadIcon size={16} />
                            <span>{isJustClicked ? ui.queuedLabel : doc.format}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 9. Next Steps (Dark Rounded #222 Card) */}
              <div id="next-steps" className={subStyles.productAnchorSection}>
                <div className={subStyles.nextStepsCard}>
                  <h2 className={subStyles.nextStepsHeading}>
                    {ui.nextStepsH2}
                  </h2>
                  <p className={subStyles.nextStepsSub}>
                    {ui.nextStepsSub}
                  </p>
                  <div className={subStyles.nextStepsActions}>
                    <Link
                      href="/new/contact"
                      className={styles.pillPrimary}
                    >
                      <span>{ui.configureProductCta}</span>
                      <ExternalLinkIcon size={16} />
                    </Link>
                    <Link
                      href="/new/where-to-buy"
                      className={styles.pillOutlineDark}
                    >
                      <span>{ui.findPartnerCta}</span>
                      <ExternalLinkIcon size={16} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
