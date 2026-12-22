"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { CmsSiteLocale } from "@/lib/cms/types";
import type { HeaderData } from "@/lib/new-fresh/schema";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import type { SearchHit } from "@/lib/new-fresh/search-ranking";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import {
  ArrowRightIcon,
  CloseIcon,
  GlobeIcon,
  MenuBarsIcon,
  SearchIcon,
  UserIcon,
} from "./icons";
import { SlidingTabs } from "./sliding-tabs";

type ActiveOverlay = "none" | "mega" | "search" | "region";

export interface HeaderSubNavConfig {
  readonly sectionTitle: string;
  readonly sectionHref: string;
  readonly links: readonly {
    readonly label: string;
    readonly href: string;
    readonly active?: boolean;
  }[];
  /** Optional Tier-2 sticky title strip used on product-line and article templates. */
  readonly pageTitleBar?: string;
}

export function NewFreshHeader({
  data,
  subNav,
  locale = "en",
}: {
  data: HeaderData;
  subNav?: HeaderSubNavConfig;
  locale?: CmsSiteLocale;
}) {
  const router = useRouter();
  const pathname = usePathname() || "/new";
  const ui = useMemo(() => getNewFreshUiDict(locale), [locale]);
  const [switchingLang, setSwitchingLang] = useState(false);

  const switchLocale = useCallback(
    async (target: CmsSiteLocale) => {
      if (switchingLang) return;
      setSwitchingLang(true);
      try {
        await fetch("/api/locale", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: target }),
        });
        setOverlay("none");
        // Navigate to clean pathname without stale ?lang= override and refresh Server Components
        if (typeof window !== "undefined" && window.location.search.includes("lang=")) {
          const params = new URLSearchParams(window.location.search);
          params.delete("lang");
          router.replace(`${pathname}${params.size ? `?${params}` : ""}${window.location.hash}`, { scroll: false });
        } else {
          router.refresh();
        }
      } finally {
        setSwitchingLang(false);
      }
    },
    [pathname, router, switchingLang],
  );
  const [overlay, setOverlay] = useState<ActiveOverlay>("none");
  // Interruptible mount/open state for GPU curtain transitions on Mega-Menu & Search
  const [megaMounted, setMegaMounted] = useState(false);
  const [megaVisible, setMegaVisible] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  const [searchVisible, setSearchVisible] = useState(false);
  const megaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [hidden, setHidden] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState(
    data.megaMenuCategories[0]?.id ?? "",
  );
  const [activeRegionId, setActiveRegionId] = useState(
    data.regions[0]?.id ?? "",
  );
  const [regionDirection, setRegionDirection] = useState<1 | -1>(1);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastScrollY = useRef(0);

  // Retain last Tier-2 title text while collapsing so closing smoothly animates without blank flash
  const [cachedTierTwoTitle, setCachedTierTwoTitle] = useState<string>(
    subNav?.pageTitleBar ?? "",
  );
  useEffect(() => {
    if (subNav?.pageTitleBar) {
      setCachedTierTwoTitle(subNav.pageTitleBar);
    }
  }, [subNav?.pageTitleBar]);
  const tierTwoExpanded = Boolean(subNav?.pageTitleBar) && overlay !== "search";

  // Shared FLIP blue sliding indicator for Top Sub-Nav
  const subNavListRef = useRef<HTMLUListElement>(null);
  const subNavLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const subNavHasMeasured = useRef(false);
  const [subNavIndicator, setSubNavIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animate: boolean;
  }>({ left: 0, width: 0, ready: false, animate: false });

  const activeSubNavLabel = useMemo(
    () => subNav?.links.find((l) => l.active)?.label ?? "",
    [subNav],
  );

  const measureSubNav = useCallback(
    (animate: boolean) => {
      const list = subNavListRef.current;
      const el = activeSubNavLabel
        ? subNavLinkRefs.current[activeSubNavLabel]
        : null;
      if (!list || !el) {
        setSubNavIndicator((prev) => ({ ...prev, ready: false }));
        return;
      }
      const listRect = list.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      setSubNavIndicator({
        left: elRect.left - listRect.left,
        width: elRect.width,
        ready: elRect.width > 0,
        animate,
      });
    },
    [activeSubNavLabel],
  );

  useLayoutEffect(() => {
    if (!subNav) {
      subNavHasMeasured.current = false;
      setSubNavIndicator((prev) => ({ ...prev, ready: false }));
      return;
    }
    measureSubNav(subNavHasMeasured.current);
    subNavHasMeasured.current = true;
  }, [subNav, measureSubNav]);

  useEffect(() => {
    const list = subNavListRef.current;
    if (!list) return;
    const ro = new ResizeObserver(() => measureSubNav(false));
    ro.observe(list);
    return () => ro.disconnect();
  }, [subNav, measureSubNav]);

  // Synchronize interruptible curtain open/close states cleanly
  const openOverlay = useCallback((next: ActiveOverlay) => {
    if (megaTimerRef.current) clearTimeout(megaTimerRef.current);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);

    if (next === "mega") {
      setSearchVisible(false);
      setSearchMounted(false);
      setMegaMounted(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setMegaVisible(true));
      });
    } else if (next === "search") {
      setMegaVisible(false);
      setMegaMounted(false);
      setSearchMounted(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSearchVisible(true);
          searchInputRef.current?.focus();
        });
      });
    } else {
      setMegaVisible(false);
      setSearchVisible(false);
      megaTimerRef.current = setTimeout(() => setMegaMounted(false), 380);
      searchTimerRef.current = setTimeout(() => setSearchMounted(false), 280);
    }
    setOverlay(next);
  }, []);

  useEffect(() => {
    return () => {
      if (megaTimerRef.current) clearTimeout(megaTimerRef.current);
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  const activeCategory = useMemo(
    () =>
      data.megaMenuCategories.find((item) => item.id === activeCategoryId) ??
      data.megaMenuCategories[0],
    [activeCategoryId, data.megaMenuCategories],
  );

  const activeRegion = useMemo(
    () =>
      data.regions.find((item) => item.id === activeRegionId) ??
      data.regions[0],
    [activeRegionId, data.regions],
  );

  const regionTabs = useMemo(
    () => data.regions.map((r) => ({ id: r.id, label: r.label })),
    [data.regions],
  );

  const searchTerm = query.trim();
  const [suggestions, setSuggestions] = useState<{ term: string; locale: CmsSiteLocale; hits: SearchHit[] | null }>();
  useEffect(() => {
    if (overlay !== "search" || !searchTerm) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: searchTerm, lang: locale });
        const response = await fetch("/api/new-search?" + params, { signal: controller.signal });
        if (!response.ok) throw new Error("Search unavailable");
        const { results } = await response.json();
        if (!controller.signal.aborted) setSuggestions({ term: searchTerm, locale, hits: results });
      } catch {
        if (!controller.signal.aborted) setSuggestions({ term: searchTerm, locale, hits: null });
      }
    }, 220);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [locale, overlay, searchTerm]);
  const current = suggestions?.term === searchTerm && suggestions.locale === locale ? suggestions : undefined;
  const filteredLinks = searchTerm ? current?.hits ?? [] : data.search.popularLinks;
  const searchUrl = "/new/search?" + new URLSearchParams({ q: searchTerm, lang: locale });

  // ABB exact scroll hide/show behavior: stays visible until > 100vh, hides on DOWN, reveals on UP
  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      const threshold = Math.max(window.innerHeight, 680);
      if (overlay !== "none") {
        setHidden(false);
        lastScrollY.current = y;
        return;
      }
      if (y <= threshold) {
        setHidden(false);
      } else if (y > lastScrollY.current + 8) {
        setHidden(true);
      } else if (y < lastScrollY.current - 8) {
        setHidden(false);
      }
      lastScrollY.current = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  // Body scroll lock & Escape key handling for open overlays
  useEffect(() => {
    if (overlay === "none") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") openOverlay("none");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [overlay, openOverlay]);

  const isSearchOpen = overlay === "search";

  return (
    <>
      <header
        className={`${styles.header} ${subStyles.headerPersistent} ${
          hidden && overlay === "none" ? styles.headerHidden : ""
        }`}
      >
        <div className={subStyles.headerTierOne}>
          <div className={styles.headerInner}>
            <div className={subStyles.headerLeftCluster}>
              <Link
                href="/new"
                className={styles.brandLink}
                aria-label={`${data.brandName} home`}
                onClick={() => openOverlay("none")}
              >
                <img
                  src={data.logoSrc}
                  alt={data.brandName}
                  className={styles.brandLogo}
                />
              </Link>

              {!isSearchOpen && subNav && (
                <nav
                  className={subStyles.subNavInline}
                  aria-label={`${subNav.sectionTitle} navigation`}
                >
                  <Link
                    href={subNav.sectionHref}
                    className={subStyles.subNavSectionTitle}
                  >
                    {subNav.sectionTitle}
                  </Link>
                  <span className={subStyles.subNavDivider} aria-hidden="true" />
                  <ul ref={subNavListRef} className={subStyles.subNavList}>
                    {subNav.links.map((item) => (
                      <li key={item.label} className={subStyles.subNavItem}>
                        <Link
                          ref={(el) => {
                            subNavLinkRefs.current[item.label] = el;
                          }}
                          href={item.href}
                          className={`${subStyles.subNavLink} ${
                            item.active ? subStyles.subNavLinkActive : ""
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                    <span
                      aria-hidden="true"
                      className={`${subStyles.subNavIndicator} ${
                        subNavIndicator.animate
                          ? subStyles.subNavIndicatorAnimated
                          : ""
                      }`}
                      style={{
                        opacity: subNavIndicator.ready ? 1 : 0,
                        transform: `translate3d(${subNavIndicator.left}px, 0, 0) scaleX(${subNavIndicator.width})`,
                      }}
                    />
                  </ul>
                </nav>
              )}
            </div>

            {isSearchOpen ? (
              <>
                <form
                  className={styles.searchBarForm}
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!searchTerm) return;
                    openOverlay("none");
                    router.push(searchUrl);
                  }}
                  role="search"
                >
                  <SearchIcon size={20} />
                  <input
                    ref={searchInputRef}
                    type="search"
                    className={styles.searchBarInput}
                    placeholder={data.search.placeholder}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    maxLength={100}
                    aria-label={ui.searchSubmit}
                  />
                  <button type="submit" className={styles.searchTermBtn}>{ui.searchSubmit}</button>
                </form>
                <button
                  type="button"
                  className={styles.closeOverlayBtn}
                  aria-label="Close search"
                  onClick={() => openOverlay("none")}
                >
                  <CloseIcon size={20} />
                </button>
              </>
            ) : (
              <div className={styles.headerControls}>
                <button
                  type="button"
                  className={`${styles.exploreBtn} ${styles.desktopOnlyControl} ${
                    overlay === "mega" ? styles.exploreBtnActive : ""
                  }`}
                  aria-expanded={overlay === "mega"}
                  onClick={() =>
                    openOverlay(overlay === "mega" ? "none" : "mega")
                  }
                >
                  <span>
                    {overlay === "mega" ? data.closeLabel : data.exploreLabel}
                  </span>
                  <MenuBarsIcon size={20} />
                </button>

                <button
                  type="button"
                  className={styles.langSwitchBtn}
                  disabled={switchingLang}
                  aria-label={
                    locale === "zh"
                      ? "Switch language to English"
                      : "切换至简体中文"
                  }
                  onClick={() => switchLocale(ui.switchTargetLocale)}
                >
                  {ui.switchToLangLabel}
                </button>

                <button
                  type="button"
                  className={`${styles.iconBtn} ${styles.desktopOnlyControl} ${
                    overlay === "region" ? styles.iconBtnActive : ""
                  }`}
                  aria-label={ui.selectRegionTitle}
                  aria-expanded={overlay === "region"}
                  onClick={() =>
                    openOverlay(overlay === "region" ? "none" : "region")
                  }
                >
                  <GlobeIcon size={20} />
                </button>

                <button
                  type="button"
                  className={`${styles.iconBtn} ${
                    isSearchOpen ? styles.iconBtnActive : ""
                  }`}
                  aria-label={ui.searchSubmit}
                  aria-expanded={isSearchOpen}
                  onClick={() => openOverlay("search")}
                >
                  <SearchIcon size={20} />
                </button>

                <Link
                  href={data.portalHref}
                  className={`${styles.iconBtn} ${styles.portalBtn} ${styles.desktopOnlyControl}`}
                  aria-label={locale === "zh" ? "管理后台" : "Admin portal"}
                >
                  <UserIcon size={20} />
                </Link>

                <button
                  type="button"
                  className={`${styles.iconBtn} ${styles.mobileOnlyBtn}`}
                  aria-label={locale === "zh" ? "打开导航菜单" : "Open navigation menu"}
                  aria-expanded={overlay === "mega"}
                  onClick={() => openOverlay("mega")}
                >
                  <MenuBarsIcon size={22} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Smoothly animated Tier-2 Title Strip (0fr <-> 1fr, zero unmount flicker) */}
        <div
          className={`${subStyles.headerTierTwoCollapse} ${
            tierTwoExpanded ? subStyles.headerTierTwoOpen : ""
          }`}
          aria-hidden={!tierTwoExpanded}
        >
          <div className={subStyles.headerTierTwoInner}>
            <div className={subStyles.headerTierTwo}>
              <div className={styles.headerInner}>
                <span className={subStyles.tierTwoTitle}>
                  {subNav?.pageTitleBar || cachedTierTwoTitle}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Overlay 1: Full-Viewport Explore Mega-Menu with GPU Curtain + Stagger Cascade */}
      {megaMounted && (
        <div
          className={`${styles.megaOverlay} ${
            megaVisible ? styles.megaOverlayVisible : styles.megaOverlayHidden
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Explore navigation"
        >
          <div className={styles.megaTopBar}>
            <div className={styles.headerInner}>
              <Link
                href="/new"
                className={styles.brandLink}
                onClick={() => openOverlay("none")}
              >
                <img
                  src={data.logoSrc}
                  alt={data.brandName}
                  className={styles.brandLogo}
                />
              </Link>
              <button
                type="button"
                className={styles.closeOverlayBtn}
                aria-label="Close navigation menu"
                onClick={() => openOverlay("none")}
              >
                <CloseIcon size={22} />
              </button>
            </div>
          </div>

          <div className={styles.megaBody}>
            <div className={styles.megaLeft}>
              <ul
                className={styles.megaPrimaryList}
                role="tablist"
                aria-orientation="vertical"
              >
                {data.megaMenuCategories.map((cat) => {
                  const isActive = cat.id === activeCategory?.id;
                  return (
                    <li key={cat.id}>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`${styles.megaPrimaryBtn} ${
                          isActive ? styles.megaPrimaryBtnActive : ""
                        }`}
                        onClick={() => setActiveCategoryId(cat.id)}
                        onMouseEnter={() => setActiveCategoryId(cat.id)}
                      >
                        {isActive && (
                          <ArrowRightIcon
                            size={20}
                            className={styles.megaPrimaryArrow}
                          />
                        )}
                        <span>{cat.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className={styles.megaFooterLinks}>
                {data.megaMenuFooterLinks.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={styles.megaFooterLink}
                    onClick={() => openOverlay("none")}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            {activeCategory && (
              <div
                key={activeCategory.id}
                className={styles.megaRight}
                role="tabpanel"
              >
                <p
                  className={`${styles.megaLead} ${styles.megaCascadeItem}`}
                  style={{ "--stagger-idx": 0 } as CSSProperties}
                >
                  {activeCategory.lead}
                </p>

                {activeCategory.highlights && (
                  <div className={styles.megaHighlightsGrid}>
                    {activeCategory.highlights.map((hl, idx) => (
                      <Link
                        key={hl.title}
                        href={hl.href}
                        className={`${styles.megaHighlightCard} ${styles.megaCascadeItem}`}
                        style={{ "--stagger-idx": idx + 1 } as CSSProperties}
                        onClick={() => openOverlay("none")}
                      >
                        <span className={styles.megaHighlightEyebrow}>
                          {hl.eyebrow}
                        </span>
                        <span className={styles.megaHighlightTitle}>
                          {hl.title}
                        </span>
                        <p className={styles.megaHighlightBody}>{hl.body}</p>
                      </Link>
                    ))}
                  </div>
                )}

                {activeCategory.links && (
                  <ul className={styles.megaLinksGrid}>
                    {activeCategory.links.map((link, idx) => (
                      <li
                        key={link.label}
                        className={styles.megaCascadeItem}
                        style={
                          {
                            "--stagger-idx": Math.min(idx + 1, 10),
                          } as CSSProperties
                        }
                      >
                        <Link
                          href={link.href}
                          className={styles.megaSubLink}
                          onClick={() => openOverlay("none")}
                        >
                          <span>{link.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Overlay 2: Search Dropdown Panel with GPU Curtain Unfold */}
      {searchMounted && (
        <div
          className={`${styles.backdropOverlay} ${
            searchVisible
              ? styles.backdropOverlayVisible
              : styles.backdropOverlayHidden
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Search suggestions"
          onClick={(e) => {
            if (e.target === e.currentTarget) openOverlay("none");
          }}
        >
          <div
            className={`${styles.searchPanel} ${
              searchVisible ? styles.searchPanelVisible : styles.searchPanelHidden
            }`}
          >
            <div className={styles.searchPopularBox}>
              <h2 className={styles.searchSectionTitle}>{locale === "zh" ? "热门搜索" : "POPULAR SEARCHES"}</h2>
              <ul className={styles.searchTermsList}>
                {data.search.popularSearches.map((term, idx) => (
                  <li
                    key={term}
                    className={styles.megaCascadeItem}
                    style={{ "--stagger-idx": idx } as CSSProperties}
                  >
                    <button
                      type="button"
                      className={styles.searchTermBtn}
                      onClick={() => setQuery(term)}
                    >
                      {term}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.searchLinksSection}>
              <h2 className={styles.searchSectionTitle}>
                {query.trim()
                  ? `RESULTS FOR "${query.trim().toUpperCase()}"`
                  : "POPULAR LINKS"}
              </h2>
              <div className={styles.searchLinksGrid}>
                {filteredLinks.length > 0 ? (
                  filteredLinks.map((item, idx) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`${styles.searchLinkCard} ${styles.megaCascadeItem}`}
                      style={{ "--stagger-idx": idx + 2 } as CSSProperties}
                      onClick={() => openOverlay("none")}
                    >
                      <span className={styles.searchLinkTitle}>
                        {item.title}
                      </span>
                      <span className={styles.searchLinkDesc}>
                        {item.description}
                      </span>
                    </Link>
                  ))
                ) : (
                  <p className={styles.searchLinkDesc} role="status">
                    {!current ? (locale === "zh" ? "正在搜索…" : "Searching…")
                      : current.hits === null ? (locale === "zh" ? "搜索暂不可用" : "Search unavailable")
                      : (locale === "zh" ? "未找到匹配内容" : "No matches found")}
                  </p>
                )}
              </div>
              {searchTerm && <Link href={searchUrl} onClick={() => openOverlay("none")}>
                {locale === "zh" ? "查看完整搜索结果" : "View all results"}
              </Link>}
            </div>
          </div>
        </div>
      )}

      {/* Overlay 3: Country / Region Selector Dialog with SlidingTabs */}
      {overlay === "region" && (
        <div
          className={styles.regionBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Select country or region"
          onClick={(e) => {
            if (e.target === e.currentTarget) openOverlay("none");
          }}
        >
          <div className={styles.regionDialog}>
            <button
              type="button"
              className={styles.regionCloseBtn}
              aria-label="Close country selector"
              onClick={() => openOverlay("none")}
            >
              <CloseIcon size={20} />
            </button>

            <h2 className={styles.regionTitle}>{ui.selectRegionTitle}</h2>
            <p className={styles.regionSubtitle}>{ui.selectRegionSub}</p>

            <div className={styles.regionGlobalRow}>
              <span className={styles.regionGlobalTitle}>
                <GlobeIcon size={20} />
                <span>{ui.globalWebsite}</span>
              </span>
              <span className={styles.regionGlobalSite}>{ui.globalLabel}</span>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <button
                  type="button"
                  className={styles.regionGlobalLang}
                  style={{
                    fontWeight: locale === "en" ? 700 : 400,
                    textDecoration: locale === "en" ? "underline" : "none",
                  }}
                  onClick={() => switchLocale("en")}
                >
                  English
                </button>
                <button
                  type="button"
                  className={styles.regionGlobalLang}
                  style={{
                    fontWeight: locale === "zh" ? 700 : 400,
                    textDecoration: locale === "zh" ? "underline" : "none",
                  }}
                  onClick={() => switchLocale("zh")}
                >
                  简体中文
                </button>
              </div>
            </div>

            <SlidingTabs
              tabs={regionTabs}
              activeId={activeRegion?.id ?? ""}
              onChange={(nextId, dir) => {
                setRegionDirection(dir);
                setActiveRegionId(nextId);
              }}
              ariaLabel="Global regions"
              compact
            />

            {activeRegion && (
              <div
                key={activeRegion.id}
                className={`${styles.regionCountryGrid} ${
                  regionDirection >= 0
                    ? subStyles.tabPanelEnterRight
                    : subStyles.tabPanelEnterLeft
                }`}
                role="tabpanel"
              >
                {activeRegion.countries.map((country) => (
                  <div key={country.name} className={styles.regionCountryRow}>
                    <span className={styles.regionCountryName}>
                      {country.name}
                    </span>
                    {country.languages.map((lang) => (
                      <a
                        key={`${country.name}-${lang.label}`}
                        href={lang.href}
                        className={styles.regionLangLink}
                        onClick={(e) => {
                          e.preventDefault();
                          const href = lang.href.toLowerCase();
                          if (href.includes("zh")) {
                            switchLocale("zh");
                          } else {
                            switchLocale("en");
                          }
                        }}
                      >
                        {lang.label}
                      </a>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
