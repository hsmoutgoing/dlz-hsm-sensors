import "server-only";
import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import type { CSSProperties } from "react";
import { newFreshPageData } from "@/lib/new-fresh/data";
import type {
  FooterData,
  HeaderData,
  NewsItem,
  StoryItem,
} from "@/lib/new-fresh/schema";
import {
  getBusinessArea as getStaticBusinessArea,
  getIndustryDetail as getStaticIndustryDetail,
  getPressRelease as getStaticPressRelease,
  getProductLine as getStaticProductLine,
  getStoryArticle as getStaticStoryArticle,
  channelPartners as staticChannelPartners,
  industryDirectory as staticIndustryDirectory,
  outrunCampaignData as staticOutrunCampaignData,
  pressReleases as staticPressReleases,
  storiesMap as staticStoriesMap,
  type BusinessAreaData,
  type ChannelPartner,
  type IndustryDetailData,
  type PressReleaseArticle,
  type PressTabId,
  type StoryArticleData,
} from "@/lib/new-fresh/subpages-data";
import { getCmsDatabase } from "./database";
import { applyLocaleOverlay, isValidOverlayLocale, normalizeSiteLocale } from "./locales";
import { hydrateProductLineWithCatalogue } from "./pim-bridge";
import {
  DEFAULT_CMS_THEME,
  type CmsArticlePayload,
  type CmsCampaignPayload,
  type CmsHomePagePayload,
  type CmsIndustryPayload,
  type CmsProductLinePayload,
  type CmsSiteLocale,
  type CmsThemePayload,
  type HydratedProductLineData,
} from "./types";

interface PublishedRow {
  doc_key: string;
  doc_type: string;
  slug: string;
  title: string;
  featured_rank: number | null;
  updated_at: string | Date;
  payload: Record<string, unknown> | string;
}

function parsePayload<T>(raw: Record<string, unknown> | string): T {
  return (typeof raw === "string" ? JSON.parse(raw) : raw) as T;
}

/**
 * Safely invokes Next.js `unstable_cache` with tag-based revalidation when inside
 * Next.js server runtime, falling back seamlessly in standalone Node tests.
 */
async function cachedQuery<T>(
  keyParts: string[],
  tags: string[],
  fn: () => Promise<T>,
  revalidateSeconds = 120,
): Promise<T> {
  try {
    const cached = unstable_cache(fn, ["hsm-v6", ...keyParts], {
      tags,
      revalidate: revalidateSeconds,
    });
    return await cached();
  } catch {
    return fn();
  }
}

export async function resolveNewFreshLocale(
  queryLang?: string | null,
): Promise<CmsSiteLocale> {
  if (queryLang) {
    return normalizeSiteLocale(queryLang.toLowerCase());
  }
  try {
    const jar = await cookies();
    const raw = jar.get("hsm-locale")?.value;
    return normalizeSiteLocale(raw);
  } catch {
    return "en";
  }
}

export function themeToCssVars(theme: CmsThemePayload): CSSProperties {
  return {
    "--nf-blue": theme.accent,
    "--nf-blue-bright": theme.accent,
    "--nf-blue-active": theme.accentHover,
    "--nf-blue-cyan": theme.gradientStart,
    "--nf-blue-tint": theme.accentSoft,
    "--nf-blue-gradient": `linear-gradient(90deg, ${theme.gradientStart} 0%, ${theme.gradientEnd} 45%, ${theme.accent} 100%)`,
  } as CSSProperties;
}

async function fetchPublishedWithLocale<T>(
  docKey: string,
  locale: CmsSiteLocale = "en",
): Promise<T | null> {
  try {
    const db = await getCmsDatabase();
    if (!db) return null;
    if (isValidOverlayLocale(locale)) {
      const rows = await db.query<{
        payload: Record<string, unknown> | string;
        translated_fields: Record<string, unknown> | string | null;
      }>(
        `SELECT r.payload, lo.translated_fields
         FROM cms_p0.documents d
         JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
         LEFT JOIN cms_p0.locale_overlays lo
           ON lo.doc_key = d.doc_key AND lo.locale = $2 AND lo.status = 'published'
         WHERE d.doc_key = $1 AND d.listed = true AND d.archived = false`,
        [docKey, locale],
      );
      if (!rows[0]) return null;
      const base = parsePayload<T>(rows[0].payload);
      const overlay = rows[0].translated_fields
        ? parsePayload<Record<string, unknown>>(rows[0].translated_fields)
        : null;
      return applyLocaleOverlay(base, overlay);
    }

    const rows = await db.query<{ payload: Record<string, unknown> | string }>(
      `SELECT r.payload
       FROM cms_p0.documents d
       JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
       WHERE d.doc_key = $1 AND d.listed = true AND d.archived = false`,
      [docKey],
    );
    if (!rows[0]) return null;
    return parsePayload<T>(rows[0].payload);
  } catch {
    return null;
  }
}

/**
 * Single-RTT batched loader for all 3 global Chrome fragments (`theme`, `header`, `footer`).
 */
export async function getPublishedChrome(
  locale: CmsSiteLocale = "en",
): Promise<{
  theme: CmsThemePayload;
  header: HeaderData;
  footer: FooterData;
}> {
  return cachedQuery(
    ["cms", "chrome", locale],
    ["cms:all", "cms:chrome"],
    async () => {
      try {
        const db = await getCmsDatabase();
        if (db) {
          const rows = await db.query<{
            doc_key: string;
            payload: Record<string, unknown> | string;
            translated_fields: Record<string, unknown> | string | null;
          }>(
            isValidOverlayLocale(locale)
              ? `SELECT d.doc_key, r.payload, lo.translated_fields
                 FROM cms_p0.documents d
                 JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
                 LEFT JOIN cms_p0.locale_overlays lo
                   ON lo.doc_key = d.doc_key AND lo.locale = $1 AND lo.status = 'published'
                 WHERE d.doc_key IN ('chrome:theme', 'chrome:header', 'chrome:footer')
                   AND d.listed = true AND d.archived = false`
              : `SELECT d.doc_key, r.payload, NULL::jsonb AS translated_fields
                 FROM cms_p0.documents d
                 JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
                 WHERE d.doc_key IN ('chrome:theme', 'chrome:header', 'chrome:footer')
                   AND d.listed = true AND d.archived = false`,
            isValidOverlayLocale(locale) ? [locale] : [],
          );
          const map = new Map<string, unknown>();
          for (const row of rows) {
            const base = parsePayload<Record<string, unknown>>(row.payload);
            const overlay = row.translated_fields
              ? parsePayload<Record<string, unknown>>(row.translated_fields)
              : null;
            map.set(row.doc_key, applyLocaleOverlay(base, overlay));
          }
          const themeRow = map.get("chrome:theme") as CmsThemePayload | undefined;
          const headerRow = map.get("chrome:header") as HeaderData | undefined;
          const footerRow = map.get("chrome:footer") as FooterData | undefined;

          const theme: CmsThemePayload = themeRow
            ? { ...DEFAULT_CMS_THEME, ...themeRow }
            : DEFAULT_CMS_THEME;
          const baseHeader = headerRow ?? newFreshPageData.header;
          return {
            theme,
            header: {
              ...baseHeader,
              brandName: theme.brandName || baseHeader.brandName,
              logoSrc: theme.logoSrc || baseHeader.logoSrc,
            },
            footer: footerRow ?? newFreshPageData.footer,
          };
        }
      } catch {
        // Fallback below
      }
      return {
        theme: DEFAULT_CMS_THEME,
        header: newFreshPageData.header,
        footer: newFreshPageData.footer,
      };
    },
  );
}

export async function getPublishedArticles(
  locale: CmsSiteLocale = "en",
): Promise<CmsArticlePayload[]> {
  return cachedQuery(
    ["cms", "articles", locale],
    ["cms:all", "cms:articles"],
    async () => {
      try {
        const db = await getCmsDatabase();
        if (!db) return [];
        const rows = await db.query<
          PublishedRow & { translated_fields: Record<string, unknown> | string | null }
        >(
          isValidOverlayLocale(locale)
            ? `SELECT d.doc_key, d.doc_type, d.slug, d.title, d.featured_rank, d.updated_at,
                      r.payload, lo.translated_fields
               FROM cms_p0.documents d
               JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
               LEFT JOIN cms_p0.locale_overlays lo
                 ON lo.doc_key = d.doc_key AND lo.locale = $1 AND lo.status = 'published'
               WHERE d.doc_type = 'article' AND d.listed = true AND d.archived = false
               ORDER BY COALESCE(d.featured_rank, 999) ASC, d.updated_at DESC`
            : `SELECT d.doc_key, d.doc_type, d.slug, d.title, d.featured_rank, d.updated_at,
                      r.payload, NULL::jsonb AS translated_fields
               FROM cms_p0.documents d
               JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
               WHERE d.doc_type = 'article' AND d.listed = true AND d.archived = false
               ORDER BY COALESCE(d.featured_rank, 999) ASC, d.updated_at DESC`,
          isValidOverlayLocale(locale) ? [locale] : [],
        );
        return rows.map((row) => {
          const base = parsePayload<CmsArticlePayload>(row.payload);
          const overlay = row.translated_fields
            ? parsePayload<Record<string, unknown>>(row.translated_fields)
            : null;
          return applyLocaleOverlay(base, overlay);
        });
      } catch {
        return [];
      }
    },
  );
}

function toStoryCard(article: CmsArticlePayload): StoryItem {
  return {
    id: article.slug,
    kind: article.categoryLabel || "Story",
    dateLabel: article.dateLabel || article.dateIso,
    title: article.title,
    excerpt: article.excerpt,
    href: `/new/stories/${article.slug}`,
    imageSrc: article.imageSrc,
    imageAlt: article.imageAlt,
  };
}

function toNewsCard(article: CmsArticlePayload): NewsItem {
  return {
    id: article.slug,
    category: article.categoryLabel || "GROUP PRESS RELEASE",
    title: article.title,
    dateIso: article.dateIso,
    href: `/new/news/${article.slug}`,
    imageSrc: article.imageSrc,
    imageAlt: article.imageAlt,
  };
}

function applyAutoFeeds(
  home: CmsHomePagePayload,
  articles: CmsArticlePayload[],
): CmsHomePagePayload {
  let next = home;

  if (home.stories.feedMode === "auto") {
    const stories = articles.filter((a) => a.channel === "story");
    if (stories.length >= 3) {
      next = {
        ...next,
        stories: {
          ...next.stories,
          featured: toStoryCard(stories[0]!),
          secondary: [toStoryCard(stories[1]!), toStoryCard(stories[2]!)],
        },
      };
    }
  }

  if (home.news.feedMode === "auto") {
    const press = articles.filter((a) => a.channel.startsWith("press_"));
    if (press.length > 0) {
      next = {
        ...next,
        news: {
          ...next.news,
          items: press.slice(0, 6).map(toNewsCard),
        },
      };
    }
  }

  return next;
}

export async function getPublishedHomeData(
  locale: CmsSiteLocale = "en",
): Promise<CmsHomePagePayload> {
  return cachedQuery(
    ["cms", "page:home", locale],
    ["cms:all", "cms:page:home", "cms:articles"],
    async () => {
      const [homeRow, articles] = await Promise.all([
        fetchPublishedWithLocale<CmsHomePagePayload>("page:home", locale),
        getPublishedArticles(locale),
      ]);

      const base: CmsHomePagePayload = homeRow ?? {
        hero: newFreshPageData.hero,
        industries: newFreshPageData.industries,
        highlights: newFreshPageData.highlights,
        stories: { ...newFreshPageData.stories, feedMode: "curated" },
        news: { ...newFreshPageData.news, feedMode: "curated" },
        technology: newFreshPageData.technology,
        contact: newFreshPageData.contact,
        hiddenBlocks: [],
      };

      return applyAutoFeeds(base, articles);
    },
  );
}

export async function getPublishedCampaignData(
  locale: CmsSiteLocale = "en",
): Promise<CmsCampaignPayload> {
  return cachedQuery(
    ["cms", "page:campaign:engineered-to-outrun", locale],
    ["cms:all", "cms:page:campaign"],
    async () => {
      const row = await fetchPublishedWithLocale<CmsCampaignPayload>(
        "page:campaign:engineered-to-outrun",
        locale,
      );
      if (row) return row;
      return {
        ...staticOutrunCampaignData,
        tabs: staticOutrunCampaignData.tabs.map((t) => ({ ...t })),
      };
    },
  );
}

export async function getPublishedIndustryDirectory(
  locale: CmsSiteLocale = "en",
): Promise<{ slug: string; name: string }[]> {
  return cachedQuery(
    ["cms", "industry-directory", locale],
    ["cms:all", "cms:industries"],
    async () => {
      try {
        const db = await getCmsDatabase();
        if (!db) return [...staticIndustryDirectory];
        const rows = await db.query<{
          slug: string;
          payload: Record<string, unknown> | string;
          translated_fields: Record<string, unknown> | string | null;
        }>(
          isValidOverlayLocale(locale)
            ? `SELECT d.slug, r.payload, lo.translated_fields
               FROM cms_p0.documents d
               JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
               LEFT JOIN cms_p0.locale_overlays lo
                 ON lo.doc_key = d.doc_key AND lo.locale = $1 AND lo.status = 'published'
               WHERE d.doc_type = 'industry' AND d.listed = true AND d.archived = false
               ORDER BY COALESCE(d.featured_rank, 999) ASC, d.slug ASC`
            : `SELECT d.slug, r.payload, NULL::jsonb AS translated_fields
               FROM cms_p0.documents d
               JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
               WHERE d.doc_type = 'industry' AND d.listed = true AND d.archived = false
               ORDER BY COALESCE(d.featured_rank, 999) ASC, d.slug ASC`,
          isValidOverlayLocale(locale) ? [locale] : [],
        );
        if (rows.length === 0) return [...staticIndustryDirectory];
        return rows.map((row) => {
          const base = parsePayload<CmsIndustryPayload>(row.payload);
          const overlay = row.translated_fields
            ? parsePayload<Record<string, unknown>>(row.translated_fields)
            : null;
          const merged = applyLocaleOverlay(base, overlay);
          return { slug: row.slug, name: merged.name };
        });
      } catch {
        return [...staticIndustryDirectory];
      }
    },
  );
}

export async function getPublishedIndustry(
  slug: string,
  locale: CmsSiteLocale = "en",
): Promise<IndustryDetailData> {
  return cachedQuery(
    ["cms", "industry", slug, locale],
    ["cms:all", "cms:industries", `cms:doc:industry:${slug}`],
    async () => {
      const row = await fetchPublishedWithLocale<CmsIndustryPayload>(
        `industry:${slug}`,
        locale,
      );
      if (row) return row;
      return getStaticIndustryDetail(slug);
    },
  );
}

export async function getPublishedBusinessArea(
  slug: string,
  locale: CmsSiteLocale = "en",
): Promise<BusinessAreaData> {
  return cachedQuery(
    ["cms", "area", slug, locale],
    ["cms:all", "cms:areas", `cms:doc:area:${slug}`],
    async () => {
      const row = await fetchPublishedWithLocale<BusinessAreaData>(
        `area:${slug}`,
        locale,
      );
      if (row) return row;
      return getStaticBusinessArea(slug);
    },
  );
}

export async function getPublishedProductLine(
  slug: string,
  locale: CmsSiteLocale = "en",
): Promise<HydratedProductLineData> {
  return cachedQuery(
    ["cms", "product_line", slug, locale],
    ["cms:all", "cms:products", `cms:doc:product_line:${slug}`],
    async () => {
      const row = await fetchPublishedWithLocale<CmsProductLinePayload>(
        `product_line:${slug}`,
        locale,
      );
      const base: CmsProductLinePayload = row ?? {
        ...getStaticProductLine(slug),
        linkedCatalogueSkus: [],
        syncCatalogueSpecs: false,
      };
      return hydrateProductLineWithCatalogue(base, locale);
    },
  );
}

export async function getPublishedPartners(
  locale: CmsSiteLocale = "en",
): Promise<ChannelPartner[]> {
  return cachedQuery(
    ["cms", "partners", locale],
    ["cms:all", "cms:partners"],
    async () => {
      try {
        const db = await getCmsDatabase();
        if (!db) return [...staticChannelPartners];
        const rows = await db.query<{
          doc_key: string;
          payload: Record<string, unknown> | string;
        }>(
          `SELECT d.doc_key, r.payload
           FROM cms_p0.documents d
           JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
           WHERE d.doc_type = 'partner' AND d.listed = true AND d.archived = false
           ORDER BY COALESCE(d.featured_rank, 999) ASC, d.updated_at DESC`,
        );
        if (rows.length === 0) return [...staticChannelPartners];

        let overlayMap = new Map<string, Record<string, unknown>>();
        if (isValidOverlayLocale(locale)) {
          const ovRows = await db.query<{
            doc_key: string;
            translated_fields: Record<string, unknown> | string;
          }>(
            `SELECT lo.doc_key, lo.translated_fields
             FROM cms_p0.locale_overlays lo
             JOIN cms_p0.documents d ON d.doc_key = lo.doc_key
             WHERE d.doc_type = 'partner' AND lo.locale = $1 AND lo.status = 'published'`,
            [locale],
          );
          overlayMap = new Map(
            ovRows.map((o) => [
              o.doc_key,
              parsePayload<Record<string, unknown>>(o.translated_fields),
            ]),
          );
        }

        return rows.map((r) => {
          const base = parsePayload<ChannelPartner>(r.payload);
          const ov = overlayMap.get(r.doc_key);
          return ov ? applyLocaleOverlay(base, ov) : base;
        });
      } catch {
        return [...staticChannelPartners];
      }
    },
  );
}

function articleToPressRelease(a: CmsArticlePayload): PressReleaseArticle {
  const tab = (a.channel.replace("press_", "") || "group") as PressTabId;
  return {
    slug: a.slug,
    tab: tab === "trade" || tab === "adhoc" ? tab : "group",
    categoryLabel: a.categoryLabel,
    title: a.title,
    dateIso: a.dateIso,
    location: a.location || "Xiamen, China",
    imageSrc: a.imageSrc,
    imageAlt: a.imageAlt,
    graphicLines: a.graphicLines,
    highlights: a.highlights.length > 0 ? a.highlights : [a.excerpt],
    paragraphs: a.paragraphs,
    downloads:
      a.downloads.length > 0
        ? a.downloads
        : [{ label: "Technical Brief Package (PDF)", size: "420 KB" }],
  };
}

function articleToStoryDetail(
  a: CmsArticlePayload,
  locale: CmsSiteLocale = "en",
): StoryArticleData {
  const isZh = locale === "zh";
  const sections: {
    heading: string;
    paragraphs: string[];
    imageSrc?: string;
    imageAlt?: string;
  }[] = [];
  let current: {
    heading: string;
    paragraphs: string[];
    imageSrc?: string;
    imageAlt?: string;
  } | null = null;
  for (const line of a.paragraphs) {
    if (line.startsWith("## ")) {
      current = { heading: line.slice(3).trim(), paragraphs: [] };
      sections.push(current);
    } else {
      if (!current) {
        current = { heading: a.categoryLabel.toUpperCase(), paragraphs: [] };
        sections.push(current);
      }
      current.paragraphs.push(line);
    }
  }
  if (a.sectionImages && a.sectionImages.length > 0) {
    sections.forEach((sec, idx) => {
      const img = a.sectionImages?.[idx];
      if (img) {
        sec.imageSrc = img.src;
        sec.imageAlt = img.alt;
      }
    });
  }
  const t0 = a.highlights[0] || a.excerpt;
  const t1 = a.highlights[1] || a.excerpt;
  const t2 = a.highlights[2] || a.excerpt;

  return {
    slug: a.slug,
    category: a.categoryLabel,
    title: a.title,
    deck: a.excerpt,
    kind: isZh ? "工程深度案例" : "Field Case Study",
    readTime: a.readTime || (isZh ? "约 4 分钟阅读" : "4 min read"),
    dateIso: a.dateIso,
    heroImage: a.imageSrc,
    heroAlt: a.imageAlt,
    takeaways: [t0, t1, t2],
    sections:
      sections.length > 0
        ? sections
        : [{ heading: isZh ? "案例概览" : "OVERVIEW", paragraphs: [a.excerpt] }],
    secondaryBanner: {
      heading:
        a.pullQuote ||
        (isZh
          ? "探索海思迈传感如何守护工业关键设备零非停"
          : "EXPLORE HOW HSM SENSORS ELIMINATES UNPLANNED DOWNTIME"),
      body: isZh
        ? "联系海思迈厦门研发与工程团队，获取无线温振试点勘测、防爆选型建议及 HSM IEM-Cloud 平台演示。"
        : "Connect with our Xiamen application engineers for Ex ia pilot surveys, wireless vibration-temperature sizing, and HSM IEM-Cloud live demos.",
      ctaLabel: isZh ? "联系海思迈工程师" : "Contact our engineers",
      ctaHref: "/new/contact",
      imageSrc: a.careersBannerImage,
    },
    hubBannerImage: a.hubBannerImage,
  };
}

export async function getPublishedPressReleases(
  locale: CmsSiteLocale = "en",
): Promise<PressReleaseArticle[]> {
  const articles = await getPublishedArticles(locale);
  const press = articles.filter((a) => a.channel.startsWith("press_"));
  if (press.length === 0) return [...staticPressReleases];
  return press.map(articleToPressRelease);
}

export async function getPublishedPressRelease(
  slug: string,
  locale: CmsSiteLocale = "en",
): Promise<PressReleaseArticle> {
  const single = await fetchPublishedWithLocale<CmsArticlePayload>(
    `article:press:${slug}`,
    locale,
  );
  if (single) return articleToPressRelease(single);
  return getStaticPressRelease(slug);
}

export async function getPublishedStory(
  slug: string,
  locale: CmsSiteLocale = "en",
): Promise<StoryArticleData> {
  const single = await fetchPublishedWithLocale<CmsArticlePayload>(
    `article:story:${slug}`,
    locale,
  );
  if (single) {
    const staticFallback = staticStoriesMap[slug];
    const mapped = articleToStoryDetail(single, locale);
    if (!staticFallback) return mapped;
    return {
      ...mapped,
      sections: mapped.sections.map((sec, idx) => ({
        ...sec,
        imageSrc: sec.imageSrc ?? staticFallback.sections[idx]?.imageSrc,
        imageAlt: sec.imageAlt ?? staticFallback.sections[idx]?.imageAlt,
      })),
      secondaryBanner: {
        ...mapped.secondaryBanner,
        imageSrc: mapped.secondaryBanner.imageSrc ?? staticFallback.secondaryBanner.imageSrc,
      },
      hubBannerImage: mapped.hubBannerImage ?? staticFallback.hubBannerImage,
    };
  }
  return getStaticStoryArticle(slug);
}

/**
 * Resolves a specific draft/submitted/published revision (optionally with an
 * in-progress or published locale overlay) for `/admin/cms/preview`.
 */
export async function getCmsPreviewState(input: {
  docKey: string;
  revisionId?: string | null;
  locale?: CmsSiteLocale;
}) {
  const locale = input.locale ?? "en";
  const chrome = await getPublishedChrome(locale);
  const home = await getPublishedHomeData(locale);
  const articles = await getPublishedArticles(locale);

  const db = await getCmsDatabase();
  if (!db) {
    return {
      chrome,
      home,
      campaign: null as CmsCampaignPayload | null,
      industry: null as CmsIndustryPayload | null,
      area: null as BusinessAreaData | null,
      productLine: null as HydratedProductLineData | null,
      article: null as CmsArticlePayload | null,
      partner: null as ChannelPartner | null,
      revisionId: null,
      locale,
    };
  }

  let revPayload: Record<string, unknown> | null = null;
  let resolvedRevId: string | null = null;

  if (input.revisionId && /^[0-9a-f-]{36}$/i.test(input.revisionId)) {
    const rows = await db.query<{
      id: string;
      doc_key: string;
      payload: Record<string, unknown> | string;
    }>(`SELECT id, doc_key, payload FROM cms_p0.revisions WHERE id = $1`, [
      input.revisionId,
    ]);
    if (rows[0] && rows[0].doc_key === input.docKey) {
      revPayload = parsePayload<Record<string, unknown>>(rows[0].payload);
      resolvedRevId = rows[0].id;
    }
  } else {
    const rows = await db.query<{
      id: string;
      payload: Record<string, unknown> | string;
    }>(
      `SELECT r.id, r.payload
       FROM cms_p0.documents d
       JOIN cms_p0.revisions r
         ON r.doc_key = d.doc_key
        AND r.id = COALESCE(d.draft_id, d.submitted_id, d.published_id)
       WHERE d.doc_key = $1`,
      [input.docKey],
    );
    if (rows[0]) {
      revPayload = parsePayload<Record<string, unknown>>(rows[0].payload);
      resolvedRevId = rows[0].id;
    }
  }

  // Apply even draft/machine_draft locale overlay during preview when locale != en
  if (revPayload && isValidOverlayLocale(locale)) {
    const loRows = await db.query<{
      translated_fields: Record<string, unknown> | string;
    }>(
      `SELECT translated_fields FROM cms_p0.locale_overlays WHERE doc_key = $1 AND locale = $2`,
      [input.docKey, locale],
    );
    if (loRows[0]) {
      const overlay = parsePayload<Record<string, unknown>>(
        loRows[0].translated_fields,
      );
      revPayload = applyLocaleOverlay(revPayload, overlay);
    }
  }

  let nextChrome = chrome;
  let nextHome = home;
  let previewCampaign: CmsCampaignPayload | null = null;
  let previewIndustry: CmsIndustryPayload | null = null;
  let previewArea: BusinessAreaData | null = null;
  let previewProductLine: HydratedProductLineData | null = null;
  let previewArticle: CmsArticlePayload | null = null;
  let previewPartner: ChannelPartner | null = null;

  if (revPayload) {
    if (input.docKey === "chrome:theme") {
      const theme = {
        ...DEFAULT_CMS_THEME,
        ...(revPayload as unknown as CmsThemePayload),
      };
      nextChrome = {
        ...chrome,
        theme,
        header: {
          ...chrome.header,
          brandName: theme.brandName || chrome.header.brandName,
          logoSrc: theme.logoSrc || chrome.header.logoSrc,
        },
      };
    } else if (input.docKey === "chrome:header") {
      nextChrome = { ...chrome, header: revPayload as unknown as HeaderData };
    } else if (input.docKey === "chrome:footer") {
      nextChrome = { ...chrome, footer: revPayload as unknown as FooterData };
    } else if (input.docKey === "page:home") {
      nextHome = applyAutoFeeds(
        revPayload as unknown as CmsHomePagePayload,
        articles,
      );
    } else if (input.docKey === "page:campaign:engineered-to-outrun") {
      previewCampaign = revPayload as unknown as CmsCampaignPayload;
    } else if (input.docKey.startsWith("industry:")) {
      previewIndustry = revPayload as unknown as CmsIndustryPayload;
    } else if (input.docKey.startsWith("area:")) {
      previewArea = revPayload as unknown as BusinessAreaData;
    } else if (input.docKey.startsWith("product_line:")) {
      previewProductLine = await hydrateProductLineWithCatalogue(
        revPayload as unknown as CmsProductLinePayload,
        locale,
      );
    } else if (input.docKey.startsWith("article:")) {
      previewArticle = revPayload as unknown as CmsArticlePayload;
    } else if (input.docKey.startsWith("partner:")) {
      previewPartner = revPayload as unknown as ChannelPartner;
    }
  }

  return {
    chrome: nextChrome,
    home: nextHome,
    campaign: previewCampaign,
    industry: previewIndustry,
    area: previewArea,
    productLine: previewProductLine,
    article: previewArticle,
    partner: previewPartner,
    revisionId: resolvedRevId,
    locale,
  };
}
