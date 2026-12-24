import type {
  FooterData,
  HeaderData,
  NewFreshPageData,
} from "@/lib/new-fresh/schema";
import type {
  BusinessAreaData,
  ChannelPartner,
  IndustryDetailData,
  PressTabId,
  ProductLineData,
} from "@/lib/new-fresh/subpages-data";

export type CmsRole = "editor" | "publisher";

export interface CmsActor {
  id: string;
  label: string;
  role: CmsRole;
  source?: "human" | "assistant" | "seed" | "cron";
}

export type CmsDocType =
  | "chrome_header"
  | "chrome_footer"
  | "chrome_theme"
  | "page_home"
  | "page_campaign"
  | "article"
  | "industry"
  | "area"
  | "product_line"
  | "partner";

export type CmsWorkflowStatus = "draft" | "review" | "approved";

export type CmsAssetKind = "image" | "video" | "document";

export type CmsImagePreset =
  | "original"
  | "16x9-L"
  | "3x4-L"
  | "4x3-L"
  | "1x1-L"
  | "thumb";

export type CmsOverlayLocale = "zh" | "de" | "es" | "fr" | "ja";
export type CmsSiteLocale = "en" | CmsOverlayLocale;

export const CMS_OVERLAY_LOCALES: readonly {
  code: CmsOverlayLocale;
  label: string;
  nativeLabel: string;
}[] = [
  { code: "zh", label: "中文 (ZH)", nativeLabel: "简体中文" },
  { code: "de", label: "Deutsch (DE)", nativeLabel: "Deutsch" },
  { code: "es", label: "Español (ES)", nativeLabel: "Español" },
  { code: "fr", label: "Français (FR)", nativeLabel: "Français" },
  { code: "ja", label: "日本語 (JA)", nativeLabel: "日本語" },
];

export interface CmsThemePayload {
  contactSettings?: import("./site-settings").ContactSettings;
  brandName: string;
  logoSrc: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  gradientStart: string;
  gradientEnd: string;
  heroDarkBg: string;
}

export type CmsHomeFeedMode = "curated" | "auto";

export interface CmsHomePagePayload {
  featuredProducts?: import("./featured").FeaturedProduct[];
  catalogueCategories?: import("./featured").CatalogueCategoryDisplay[];
  hero: NewFreshPageData["hero"];
  industries: NewFreshPageData["industries"];
  highlights: NewFreshPageData["highlights"];
  stories: NewFreshPageData["stories"] & {
    feedMode?: CmsHomeFeedMode;
  };
  news: NewFreshPageData["news"] & {
    feedMode?: CmsHomeFeedMode;
  };
  technology: NewFreshPageData["technology"];
  contact: NewFreshPageData["contact"];
  hiddenBlocks?: string[];
}

export interface CmsCampaignTabStory {
  title: string;
  meta: string;
  excerpt: string;
  imageSrc: string;
  href: string;
}

export interface CmsCampaignPayload {
  eyebrow: string;
  headline: string;
  subtitle: string;
  videoSrc: string;
  heroPoster: string;
  quoteSection?: {
    quote: string;
    attribution: string;
    imageSrc: string;
    imageAlt: string;
    ctaLabel: string;
    ctaHref: string;
  };
  heroVideoSpotlight?: {
    title: string;
    posterSrc: string;
    videoSrc: string;
  };
  skiesSplit?: {
    heading: string;
    body: string;
    imageSrc: string;
    imageAlt: string;
    ctaLabel: string;
    ctaHref: string;
  };
  featureBanner: {
    eyebrow: string;
    heading: string;
    body: string;
    imageSrc: string;
    ctaLabel: string;
    ctaHref: string;
  };
  manifesto: {
    heading: string;
    body: string;
    ctaLabel: string;
  };
  tabs: {
    id: string;
    label: string;
    title: string;
    body: string;
    imageSrc: string;
    ctaLabel: string;
    ctaHref: string;
    stories?: CmsCampaignTabStory[];
  }[];
  bottomBanner?: {
    heading: string;
    body: string;
    imageSrc: string;
    ctaLabel: string;
    ctaHref: string;
  };
  followSection?: {
    heading: string;
    body: string;
    imageSrc: string;
    imageAlt: string;
  };
}

export type CmsBusinessAreaPayload = BusinessAreaData;

export interface CmsIndustryPayload extends IndustryDetailData {
  readonly linkedCatalogueSkus?: readonly string[];
}

export interface CmsLinkedCatalogueModel {
  sku: string;
  model: string;
  name: string;
  category: string;
  summary: string;
  image: string;
  href: string;
  specGroups: { title: string; rows: { label: string; value: string }[] }[];
}

export interface CmsProductLinePayload extends ProductLineData {
  readonly linkedCatalogueSkus?: readonly string[];
  readonly catalogueLinksConfirmed?: boolean;
  readonly syncCatalogueSpecs?: boolean;
}

export interface HydratedProductLineData extends CmsProductLinePayload {
  readonly linkedModels: readonly CmsLinkedCatalogueModel[];
}

export type CmsPartnerPayload = ChannelPartner;

export type CmsArticleChannel = "story" | `press_${PressTabId}`;

export interface CmsArticlePayload {
  channel: CmsArticleChannel;
  slug: string;
  categoryLabel: string;
  title: string;
  dateLabel: string;
  dateIso: string;
  readTime?: string;
  location?: string;
  excerpt: string;
  imageSrc: string;
  imageAlt: string;
  imageAssetId?: string;
  pullQuote?: string;
  sectionImages?: { src: string; alt: string }[];
  careersBannerImage?: string;
  hubBannerImage?: string;
  graphicLines?: [string, string];
  highlights: string[];
  paragraphs: string[];
  downloads: { label: string; size: string; href?: string; assetId?: string }[];
  featuredOnHome?: boolean;
  featuredRank?: number | null;
}

export type CmsChromeHeaderPayload = HeaderData;
export type CmsChromeFooterPayload = FooterData;

export type CmsPayload =
  | CmsThemePayload
  | CmsChromeHeaderPayload
  | CmsChromeFooterPayload
  | CmsHomePagePayload
  | CmsCampaignPayload
  | CmsBusinessAreaPayload
  | CmsIndustryPayload
  | CmsProductLinePayload
  | CmsPartnerPayload
  | CmsArticlePayload
  | Record<string, unknown>;

export interface CmsRevision {
  id: string;
  docKey: string;
  payload: Record<string, unknown>;
  actor: CmsActor;
  note: string | null;
  createdAt: string;
}

export interface CmsLocaleOverlay {
  docKey: string;
  locale: CmsOverlayLocale;
  baseRevisionId: string | null;
  translatedFields: Record<string, unknown>;
  status: "machine_draft" | "draft" | "published";
  actor: CmsActor;
  updatedAt: string;
}

export interface CmsEvent {
  id: string;
  docKey: string | null;
  assetId: string | null;
  action:
    | "seed"
    | "create"
    | "save"
    | "discard-draft"
    | "submit"
    | "publish"
    | "reject"
    | "rollback"
    | "list"
    | "unlist"
    | "archive"
    | "restore"
    | "upload"
    | "asset-update"
    | "cf-purge";
  revisionId: string | null;
  actor: CmsActor;
  reason: string | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface CmsDocumentSummary {
  docKey: string;
  docType: CmsDocType;
  slug: string;
  title: string;
  head: string;
  workflow: CmsWorkflowStatus;
  listed: boolean;
  archived: boolean;
  hasPublished: boolean;
  hasDraft: boolean;
  hasSubmitted: boolean;
  featuredRank: number | null;
  scheduledAt: string | null;
  updatedAt: string;
}

export interface CmsDocumentDetail {
  docKey: string;
  docType: CmsDocType;
  slug: string;
  title: string;
  head: string;
  listed: boolean;
  archived: boolean;
  featuredRank: number | null;
  scheduledAt: string | null;
  published?: CmsRevision;
  draft?: CmsRevision;
  submitted?: CmsRevision;
  history: CmsRevision[];
  events: CmsEvent[];
}

export interface CmsAsset {
  id: string;
  kind: CmsAssetKind;
  filename: string;
  contentType: string;
  bytes: number;
  width: number | null;
  height: number | null;
  focalX: number;
  focalY: number;
  altDefault: string;
  storageProvider: "cloudflare-r2" | "local-r2";
  objectKey: string;
  publicUrl: string | null;
  visibility: "private" | "public";
  actor: CmsActor;
  createdAt: string;
  updatedAt: string;
  urls: Record<CmsImagePreset, string>;
}

export interface CloudflareStackStatus {
  databaseMode: "cloud-postgres" | "local-pglite" | "disabled";
  databaseReady: boolean;
  r2Configured: boolean;
  documentBucketConfigured: boolean;
  localMedia: boolean;
  imageTransformEnabled: boolean;
  cachePurgeConfigured: boolean;
  turnstileConfigured: boolean;
}

export type CmsCommand =
  | {
      action: "save";
      expectedHead: string;
      payload: Record<string, unknown>;
      title?: string;
      note?: string;
      featuredRank?: number | null;
    }
  | { action: "discard-draft"; expectedHead: string; expectedDraft: string }
  | { action: "submit"; expectedHead: string }
  | {
      action: "publish";
      expectedHead: string;
      expectedSubmission?: string;
      directFromDraft?: boolean;
    }
  | {
      action: "schedule";
      expectedHead: string;
      scheduledAt: string | null;
    }
  | {
      action: "reject";
      expectedHead: string;
      expectedSubmission: string;
      reason: string;
    }
  | { action: "rollback"; expectedHead: string; revisionId: string }
  | {
      action: "list" | "unlist" | "archive" | "restore";
      expectedHead: string;
    };

export const DEFAULT_CMS_THEME: CmsThemePayload = {
  brandName: "HSM Sensors",
  logoSrc: "/brand/logo.png",
  accent: "#0062ff",
  accentHover: "#004ecc",
  accentSoft: "#eaf2ff",
  gradientStart: "#00b8e6",
  gradientEnd: "#0062ff",
  heroDarkBg: "#0a0e14",
};
