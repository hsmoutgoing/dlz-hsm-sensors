import { translate } from '@/lib/new-fresh/translate';
import "server-only";
import { getPublication } from "./publication";
import { publicDownloads } from "./documents";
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

function parsePayload<T>(raw: Record<string, unknown> | string): T {
  return (typeof raw === "string" ? JSON.parse(raw) : raw) as T;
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

export async function getPublishedChrome(locale: CmsSiteLocale = "en") {
  const site = await getPublication(locale);
  const theme = { ...DEFAULT_CMS_THEME, ...site.get<CmsThemePayload>("chrome:theme"), brandName: site.brand };
  const header = site.get<HeaderData>("chrome:header");
  const footer = site.get<FooterData>("chrome:footer");
  return {
    theme,
    header: {
      ...(header ?? { ...newFreshPageData.header, megaMenuCategories: [], megaMenuFooterLinks: [], regions: [],
        search: { ...newFreshPageData.header.search, popularLinks: [], popularSearches: [] } }),
      brandName: theme.brandName,
      logoSrc: theme.logoSrc,
    } as HeaderData,
    footer: footer ?? { columns: [], sloganLines: ["", ""], copyright: "", legalLinks: [], socials: [] } as FooterData,
    routes: site.routes,
  };
}

export async function getPublishedArticles(locale: CmsSiteLocale = "en") {
  return (await getPublication(locale)).list<CmsArticlePayload>("article:");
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
  const stories = articles.filter(article => article.channel === "story");
  const press = articles.filter(article => article.channel.startsWith("press_"));
  const links = new Set(stories.map(article => "/new/stories/" + article.slug));
  const cards = home.stories.feedMode === "auto" ? stories.map(toStoryCard) :
    [home.stories.featured, ...home.stories.secondary].filter(item => !item.href.startsWith("/new/stories/") || links.has(item.href));
  const items = home.news.feedMode === "auto" ? press.slice(0, 6).map(toNewsCard) : home.news.items;
  const hidden = new Set(home.hiddenBlocks);
  if (!cards.length) hidden.add("stories");
  if (!items.length) hidden.add("news");
  for (const block of ["industries", "technology", "highlights", "contact"] as const) {
    if (!home[block].items.length) hidden.add(block);
  }
  return {
    ...home,
    stories: { ...home.stories, featured: cards[0] ?? home.stories.featured, secondary: cards.slice(1, 3) },
    news: { ...home.news, items },
    hiddenBlocks: [...hidden],
  };
}

export async function getPublishedHomeData(locale: CmsSiteLocale = "en") {
  const site = await getPublication(locale);
  const home = site.get<CmsHomePagePayload>("page:home");
  if (!home) return null;
  const visible = applyAutoFeeds(home, site.list<CmsArticlePayload>("article:"));
  if (!site.visible(visible.stories.cta.href)) {
    visible.stories = { ...visible.stories, cta: { ...visible.stories.cta, href: "/new/media" } };
  }
  if (!site.visible(visible.hero.cta.href)) visible.hero = { ...visible.hero, cta: { ...visible.hero.cta, href: "" } };
  const isZh = locale === "zh";
  visible.contact = { ...visible.contact, items: visible.contact.items.map(item => {
    if (item.id !== "partner-network" || item.cta.href !== "/products") return item;
    return {
      ...item,
      title: isZh ? "需要防爆证书或产品规格书？" : translate(locale, "Need Ex ia certificates or datasheets?"),
      cta: { label: isZh ? "申请产品资料" : translate(locale, "Request documentation"), href: "/new/contact?intent=datasheet" },
    };
  }) };
  return visible;
}

export async function getPublishedCampaignData(locale: CmsSiteLocale = "en") {
  return (await getPublication(locale)).get<CmsCampaignPayload>("page:campaign:engineered-to-outrun");
}

export async function getPublishedIndustryDirectory(locale: CmsSiteLocale = "en") {
  return (await getPublication(locale)).list<CmsIndustryPayload>("industry:").map(({ slug, name }) => ({ slug, name }));
}

export async function getPublishedIndustry(slug: string, locale: CmsSiteLocale = "en") {
  const site = await getPublication(locale);
  const industry = site.get<CmsIndustryPayload>("industry:" + slug);
  if (industry?.featuredStories && !site.visible(industry.featuredStories.featured.href)) {
    return { ...industry, featuredStories: undefined };
  }
  return industry;
}

export async function getPublishedBusinessArea(slug: string, locale: CmsSiteLocale = "en") {
  return (await getPublication(locale)).get<BusinessAreaData>("area:" + slug);
}

export async function getInquirySubject(kind: "series" | "industry", slug: string, locale: CmsSiteLocale) {
  const site = await getPublication(locale);
  return site.routes["/new/" + (kind === "series" ? "products" : "industries") + "/" + slug] ?? null;
}

export async function getPublishedProductLines(locale: CmsSiteLocale = "en") {
  return (await getPublication(locale)).list<CmsProductLinePayload>("product_line:");
}

export async function getPublishedProductLine(slug: string, locale: CmsSiteLocale = "en") {
  const line = (await getPublication(locale)).get<CmsProductLinePayload>("product_line:" + slug);
  if (!line) return null;
  const downloads = await publicDownloads(line.downloads);
  return hydrateProductLineWithCatalogue({ ...line, downloads }, locale);
}

export async function getPublishedPartners(locale: CmsSiteLocale = "en") {
  const site = await getPublication(locale);
  const { contact } = site;
  const address = locale === "zh" ? contact.addressZh : translate(locale, contact.addressEn);
  return site.list<ChannelPartner>("partner:").map(partner => {
    if (partner.id !== "cp-1") return partner;
    return { ...partner, addressLines: [address, contact.primaryPhone, contact.secondaryPhone, contact.email] };
  });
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
    downloads: [],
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
    kind: isZh ? "工程深度案例" : translate(locale, "Field Case Study"),
    readTime: a.readTime || (isZh ? "约 4 分钟阅读" : translate(locale, "4 min read")),
    dateIso: a.dateIso,
    heroImage: a.imageSrc,
    heroAlt: a.imageAlt,
    takeaways: [t0, t1, t2],
    sections:
      sections.length > 0
        ? sections
        : [{ heading: isZh ? "案例概览" : translate(locale, "OVERVIEW"), paragraphs: [a.excerpt] }],
    secondaryBanner: {
      heading:
        a.pullQuote ||
        (isZh
          ? "探索海思迈传感如何守护工业关键设备零非停"
          : translate(locale, "EXPLORE HOW HSM SENSORS ELIMINATES UNPLANNED DOWNTIME")),
      body: isZh
        ? "联系海思迈厦门研发与工程团队，获取无线温振试点勘测、防爆选型建议及 HSM IEM-Cloud 平台演示。"
        : translate(locale, "Connect with our Xiamen application engineers for Ex ia pilot surveys, wireless vibration-temperature sizing, and HSM IEM-Cloud live demos."),
      ctaLabel: isZh ? "联系海思迈工程师" : translate(locale, "Contact our engineers"),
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
  return press.map(articleToPressRelease);
}

export async function getPublishedPressRelease(
  slug: string,
  locale: CmsSiteLocale = "en",
) {
  const article = (await getPublication(locale)).get<CmsArticlePayload>("article:press:" + slug);
  if (!article || !article.channel.startsWith("press_")) return null;
  return { ...articleToPressRelease(article), downloads: await publicDownloads(article.downloads) };
}

export async function getPublishedStory(slug: string, locale: CmsSiteLocale = "en") {
  const story = (await getPublication(locale)).get<CmsArticlePayload>("article:story:" + slug);
  return story?.channel === "story" ? articleToStoryDetail(story, locale) : null;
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
  const home = await getPublishedHomeData(locale) ?? { ...newFreshPageData, hiddenBlocks: ["hero", "industries", "highlights", "stories", "news", "technology", "contact"] };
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
        { ...(revPayload as unknown as CmsProductLinePayload), downloads: ((revPayload as unknown as CmsProductLinePayload).downloads ?? [])
          .filter(item => item.assetId).map(item => ({ ...item, href: "/admin/cms/api/assets/" + item.assetId })) },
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
