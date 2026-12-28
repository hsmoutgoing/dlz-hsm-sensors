import { categories } from "@/lib/categories";
import { contactSchema } from "./site-settings";
import { z } from "zod";
import type { CmsDocType } from "./types";
import { catalogueCategorySchema, featuredProductSchema, uniqueBy } from "./featured";

const safeUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine(
    (v) =>
      v.startsWith("/") ||
      v.startsWith("https://") ||
      v.startsWith("http://") ||
      v.startsWith("#"),
    "URL must start with /, #, http://, or https://",
  );

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case");

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Expected 6-digit hex color like #0062ff");

export const ctaLinkSchema = z.object({
  label: z.string().trim().min(1).max(120),
  href: safeUrlSchema,
  external: z.boolean().optional(),
});

export const cmsThemeSchema = z.object({
  contactSettings: contactSchema.optional(),
  brandName: z.string().trim().min(1).max(80),
  logoSrc: safeUrlSchema,
  accent: hexColorSchema,
  accentHover: hexColorSchema,
  accentSoft: hexColorSchema,
  gradientStart: hexColorSchema,
  gradientEnd: hexColorSchema,
  heroDarkBg: hexColorSchema,
});

export const cmsHeaderSchema = z.object({
  brandName: z.string().trim().min(1).max(80),
  logoSrc: safeUrlSchema,
  exploreLabel: z.string().trim().min(1).max(60),
  closeLabel: z.string().trim().min(1).max(40),
  portalHref: safeUrlSchema,
  megaMenuCategories: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(80),
        lead: z.string().trim().min(1).max(280),
        highlights: z
          .array(
            z.object({
              eyebrow: z.string().trim().min(1).max(80),
              title: z.string().trim().min(1).max(140),
              body: z.string().trim().min(1).max(260),
              href: safeUrlSchema,
            }),
          )
          .optional(),
        links: z
          .array(
            z.object({
              label: z.string().trim().min(1).max(100),
              href: safeUrlSchema,
            }),
          )
          .optional(),
      }),
    )
    .min(1)
    .max(12),
  megaMenuFooterLinks: z.array(ctaLinkSchema).max(8),
  search: z.object({
    placeholder: z.string().trim().min(1).max(120),
    popularSearches: z.array(z.string().trim().min(1).max(80)).max(12),
    popularLinks: z
      .array(
        z.object({
          title: z.string().trim().min(1).max(120),
          description: z.string().trim().min(1).max(220),
          href: safeUrlSchema,
        }),
      )
      .max(10),
  }),
  regions: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(40),
        label: z.string().trim().min(1).max(80),
        countries: z.array(
          z.object({
            name: z.string().trim().min(1).max(80),
            languages: z.array(
              z.object({
                label: z.string().trim().min(1).max(60),
                href: safeUrlSchema,
              }),
            ),
          }),
        ),
      }),
    )
    .min(1),
});

export const cmsFooterSchema = z.object({
  columns: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        links: z.array(ctaLinkSchema).max(16),
      }),
    )
    .min(1)
    .max(6),
  sloganLines: z.tuple([
    z.string().trim().min(1).max(60),
    z.string().trim().min(1).max(60),
  ]),
  copyright: z.string().trim().min(1).max(160),
  legalLinks: z.array(ctaLinkSchema).max(12),
  socials: z
    .array(
      z.object({
        id: z.enum(["facebook", "instagram", "linkedin", "x", "youtube"]),
        label: z.string().trim().min(1).max(60),
        href: z.union([z.literal(""), safeUrlSchema.refine(url => !url.startsWith("//"))]),
      }),
    )
    .max(8),
});

const storyItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  kind: z.string().trim().min(1).max(60),
  dateLabel: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(180),
  excerpt: z.string().trim().min(1).max(400),
  href: safeUrlSchema,
  imageSrc: safeUrlSchema,
  imageAlt: z.string().trim().min(1).max(220),
});

export const cmsHomePageSchema = z.object({
  hero: z.object({
    type: z.literal("pageheaderpromo"),
    eyebrow: z.string().trim().min(1).max(80),
    headline: z.string().trim().min(1).max(120),
    subtitle: z.string().trim().min(1).max(240),
    cta: ctaLinkSchema,
    videoSrc: safeUrlSchema,
    posterSrc: safeUrlSchema,
  }),
  industries: z.object({
    type: z.literal("linkscarousel"),
    heading: z.string().trim().min(1).max(140),
    subtitle: z.string().trim().min(1).max(320),
    cta: ctaLinkSchema,
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          title: z.string().trim().min(1).max(100),
          subtitle: z.string().trim().min(1).max(240),
          href: safeUrlSchema,
          imageSrc: safeUrlSchema,
          imageAlt: z.string().trim().min(1).max(220),
        }),
      )
      .min(1)
      .max(18),
  }),
  highlights: z.object({
    type: z.literal("contenthighlights"),
    heading: z.string().trim().min(1).max(160),
    subtitle: z.string().trim().min(1).max(320),
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          tabLabel: z.string().trim().min(1).max(80),
          title: z.string().trim().min(1).max(120),
          description: z.string().trim().min(1).max(400),
          href: safeUrlSchema,
          imageSrc: safeUrlSchema,
          imageAlt: z.string().trim().min(1).max(220),
        }),
      )
      .min(1)
      .max(10),
  }),
  stories: z.object({
    type: z.literal("articlespromo"),
    heading: z.string().trim().min(1).max(120),
    cta: ctaLinkSchema,
    feedMode: z.enum(["curated", "auto"]).optional(),
    featured: storyItemSchema,
    secondary: z.tuple([storyItemSchema, storyItemSchema]),
  }),
  news: z.object({
    type: z.literal("newsgridpromo"),
    heading: z.string().trim().min(1).max(120),
    cta: ctaLinkSchema,
    feedMode: z.enum(["curated", "auto"]).optional(),
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          category: z.string().trim().min(1).max(60),
          title: z.string().trim().min(1).max(200),
          dateIso: z.string().trim().min(4).max(30),
          href: safeUrlSchema,
          imageSrc: safeUrlSchema.optional(),
          imageAlt: z.string().trim().min(1).max(220),
          graphicLines: z
            .tuple([z.string().max(40), z.string().max(40)])
            .optional(),
        }),
      )
      .min(1)
      .max(9),
  }),
  technology: z.object({
    type: z.literal("richcontenthighlights"),
    heading: z.string().trim().min(1).max(140),
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          tabLabel: z.string().trim().min(1).max(80),
          title: z.string().trim().min(1).max(140),
          description: z.string().trim().min(1).max(400),
          cta: ctaLinkSchema,
          imageSrc: safeUrlSchema,
          imageAlt: z.string().trim().min(1).max(220),
        }),
      )
      .min(1)
      .max(10),
  }),
  contact: z.object({
    type: z.literal("links"),
    heading: z.string().trim().min(1).max(140),
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          title: z.string().trim().min(1).max(120),
          cta: ctaLinkSchema,
          imageSrc: safeUrlSchema,
          imageAlt: z.string().trim().min(1).max(220),
        }),
      )
      .min(1)
      .max(6),
  }),
  hiddenBlocks: z.array(z.string().trim().min(1).max(40)).max(8).optional(),
  featuredProducts: z.array(featuredProductSchema).max(6).refine(items => uniqueBy(items, "target"), "主推项不能重复").optional(),
  catalogueCategories: z.array(catalogueCategorySchema).max(categories.length).refine(items => uniqueBy(items, "slug"), "分类不能重复").optional(),
});

export const cmsCampaignSchema = z.object({
  eyebrow: z.string().trim().min(1).max(80),
  headline: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().min(1).max(240),
  videoSrc: safeUrlSchema,
  heroPoster: safeUrlSchema,
  quoteSection: z
    .object({
      quote: z.string().trim().min(1).max(500),
      attribution: z.string().trim().min(1).max(160),
      imageSrc: safeUrlSchema,
      imageAlt: z.string().trim().min(1).max(220),
      ctaLabel: z.string().trim().min(1).max(80),
      ctaHref: safeUrlSchema,
    })
    .optional(),
  heroVideoSpotlight: z
    .object({
      title: z.string().trim().min(1).max(180),
      posterSrc: safeUrlSchema,
      videoSrc: safeUrlSchema,
    })
    .optional(),
  skiesSplit: z
    .object({
      heading: z.string().trim().min(1).max(160),
      body: z.string().trim().min(1).max(600),
      imageSrc: safeUrlSchema,
      imageAlt: z.string().trim().min(1).max(220),
      ctaLabel: z.string().trim().min(1).max(80),
      ctaHref: safeUrlSchema,
    })
    .optional(),
  featureBanner: z.object({
    eyebrow: z.string().trim().min(1).max(80),
    heading: z.string().trim().min(1).max(160),
    body: z.string().trim().min(1).max(600),
    imageSrc: safeUrlSchema,
    ctaLabel: z.string().trim().min(1).max(80),
    ctaHref: safeUrlSchema,
  }),
  manifesto: z.object({
    heading: z.string().trim().min(1).max(160),
    body: z.string().trim().min(1).max(600),
    ctaLabel: z.string().trim().min(1).max(80),
  }),
  tabs: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(80),
        title: z.string().trim().min(1).max(160),
        body: z.string().trim().min(1).max(500),
        imageSrc: safeUrlSchema,
        ctaLabel: z.string().trim().min(1).max(80),
        ctaHref: safeUrlSchema,
        stories: z
          .array(
            z.object({
              title: z.string().trim().min(1).max(180),
              meta: z.string().trim().min(1).max(80),
              excerpt: z.string().trim().min(1).max(400),
              imageSrc: safeUrlSchema,
              href: safeUrlSchema,
            }),
          )
          .max(6)
          .optional(),
      }),
    )
    .min(1)
    .max(8),
  bottomBanner: z
    .object({
      heading: z.string().trim().min(1).max(160),
      body: z.string().trim().min(1).max(500),
      imageSrc: safeUrlSchema,
      ctaLabel: z.string().trim().min(1).max(80),
      ctaHref: safeUrlSchema,
    })
    .optional(),
  followSection: z
    .object({
      heading: z.string().trim().min(1).max(120),
      body: z.string().trim().min(1).max(400),
      imageSrc: safeUrlSchema,
      imageAlt: z.string().trim().min(1).max(220),
    })
    .optional(),
});

export const cmsBusinessAreaSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1).max(100),
  heroSubtitle: z.string().trim().min(1).max(260),
  heroImage: safeUrlSchema,
  heroVideo: safeUrlSchema.optional(),
  challengeHeading: z.string().trim().min(1).max(180),
  challengeBody: z.string().trim().min(1).max(1000),
  videoPoster: safeUrlSchema,
  spotlightVideo: safeUrlSchema.optional(),
  subNavLinks: z
    .array(z.object({ label: z.string().trim().min(1).max(60), href: safeUrlSchema }))
    .min(1)
    .max(8),
  pillarsHeading: z.string().trim().min(1).max(160).optional(),
  pillars: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(140),
        body: z.string().trim().min(1).max(420),
        imageSrc: safeUrlSchema.optional(),
        href: safeUrlSchema.optional(),
      }),
    )
    .max(6)
    .optional(),
  offeringsHeading: z.string().trim().min(1).max(160).optional(),
  offerings: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        subtitle: z.string().trim().min(1).max(260),
        href: safeUrlSchema,
        imageSrc: safeUrlSchema,
      }),
    )
    .min(1)
    .max(8),
  areaNews: z
    .object({
      heading: z.string().trim().min(1).max(140),
      items: z
        .array(
          z.object({
            id: z.string().trim().min(1).max(80),
            category: z.string().trim().min(1).max(60),
            title: z.string().trim().min(1).max(220),
            dateIso: z.string().trim().min(4).max(30),
            href: safeUrlSchema,
            imageSrc: safeUrlSchema,
            imageAlt: z.string().trim().min(1).max(220),
          }),
        )
        .min(1)
        .max(6),
    })
    .optional(),
});

export const cmsIndustrySchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1).max(100),
  heroSubtitle: z.string().trim().min(1).max(260),
  heroImage: safeUrlSchema,
  heroVideo: safeUrlSchema.optional(),
  introHeading: z.string().trim().min(1).max(180),
  introBody: z.string().trim().min(1).max(1200),
  pillarsHeading: z.string().trim().min(1).max(160).optional(),
  pillars: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(140),
        body: z.string().trim().min(1).max(400),
      }),
    )
    .max(6)
    .optional(),
  stats: z
    .array(
      z.object({
        value: z.string().trim().min(1).max(40),
        label: z.string().trim().min(1).max(220),
      }),
    )
    .min(1)
    .max(6),
  solutionHeading: z.string().trim().min(1).max(160).optional(),
  bentoCards: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(140),
        subtitle: z.string().trim().min(1).max(260),
        imageSrc: safeUrlSchema,
        href: safeUrlSchema,
      }),
    )
    .max(6)
    .optional(),
  solutionTabs: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(80),
        title: z.string().trim().min(1).max(160),
        body: z.string().trim().min(1).max(600),
        imageSrc: safeUrlSchema,
        ctaLabel: z.string().trim().min(1).max(80),
        ctaHref: safeUrlSchema,
      }),
    )
    .min(1)
    .max(8),
  featuredStories: z
    .object({
      heading: z.string().trim().min(1).max(140),
      featured: storyItemSchema,
      secondary: z.tuple([storyItemSchema, storyItemSchema]),
    })
    .optional(),
  linkedCatalogueSkus: z.array(z.string().trim().min(1).max(120)).max(24).optional(),
});

export const cmsProductLineSchema = z.object({
  slug: slugSchema,
  areaName: z.string().trim().min(1).max(80),
  areaHref: safeUrlSchema,
  breadcrumbs: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        href: safeUrlSchema.optional(),
      }),
    )
    .min(1)
    .max(8),
  shortTitle: z.string().trim().min(1).max(80),
  heroTitle: z.string().trim().min(1).max(120),
  heroTagline: z.string().trim().min(1).max(280),
  videoSrc: safeUrlSchema,
  heroPoster: safeUrlSchema,
  overviewHeading: z.string().trim().min(1).max(180),
  overviewParagraphs: z.array(z.string().trim().min(1).max(1800)).min(1).max(12),
  overviewImage: safeUrlSchema.optional(),
  overviewImageAlt: z.string().trim().min(1).max(220).optional(),
  secondaryHighlight: z
    .object({
      heading: z.string().trim().min(1).max(180),
      body: z.string().trim().min(1).max(1000),
      imageSrc: safeUrlSchema,
      imageAlt: z.string().trim().min(1).max(220),
    })
    .optional(),
  benefits: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        body: z.string().trim().min(1).max(400),
      }),
    )
    .min(1)
    .max(8),
  gallery: z
    .array(
      z.object({
        src: safeUrlSchema,
        alt: z.string().trim().min(1).max(220),
        caption: z.string().trim().min(1).max(260),
      }),
    )
    .min(1)
    .max(12),
  specHeaders: z.array(z.string().trim().min(1).max(80)).min(2).max(10),
  specRows: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(120),
        values: z.array(z.string().trim().max(160)).min(1).max(9),
      }),
    )
    .min(1)
    .max(30),
  relatedContent: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        meta: z.string().trim().min(1).max(80),
        href: safeUrlSchema,
        imageSrc: safeUrlSchema,
      }),
    )
    .max(8),
  relatedOfferings: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        subtitle: z.string().trim().min(1).max(240),
        href: safeUrlSchema,
        imageSrc: safeUrlSchema,
      }),
    )
    .max(8),
  videoTitle: z.string().trim().min(1).max(160),
  videoDescription: z.string().trim().min(1).max(500),
  downloads: z
    .array(
      z.object({
        assetId: z.string().uuid().optional(),
        id: z.string().trim().min(1).max(60),
        category: z.enum([
          "Brochure",
          "Certificate",
          "Data sheet",
          "Manual",
          "Drawing",
        ]),
        popular: z.boolean().optional(),
        title: z.string().trim().min(1).max(180),
        summary: z.string().trim().min(1).max(360),
        language: z.string().trim().min(1).max(40),
        date: z.string().trim().min(1).max(40),
        size: z.string().trim().min(1).max(40),
        format: z.enum(["PDF", "ZIP"]),
        thumbSrc: safeUrlSchema.optional(),
      }),
    )
    .max(24),
  linkedCatalogueSkus: z.array(z.string().trim().min(1).max(120)).max(24).optional(),
  syncCatalogueSpecs: z.boolean().optional(),
  catalogueLinksConfirmed: z.boolean().optional(),
});

export const cmsPartnerSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Partner ID must be lowercase alphanumeric/hyphen"),
  name: z.string().trim().min(2).max(160),
  country: z.string().trim().min(2).max(80),
  city: z.string().trim().min(1).max(80),
  addressLines: z.array(z.string().trim().min(1).max(160)).min(1).max(5),
  products: z.array(z.string().trim().min(1).max(80)).min(1).max(10),
  channelTypes: z.array(z.string().trim().min(1).max(80)).min(1).max(6),
  productLine: z.string().trim().min(1).max(100),
  expertise: z.string().trim().min(1).max(100),
  valueProvider: z.boolean(),
});

export const cmsArticleSchema = z.object({
  channel: z.enum(["story", "press_group", "press_trade", "press_adhoc"]),
  slug: slugSchema,
  categoryLabel: z.string().trim().min(1).max(80),
  title: z.string().trim().min(2).max(200),
  dateLabel: z.string().trim().min(1).max(60),
  dateIso: z.string().trim().min(4).max(30),
  readTime: z.string().trim().max(40).optional(),
  location: z.string().trim().max(100).optional(),
  excerpt: z.string().trim().min(1).max(500),
  imageSrc: safeUrlSchema,
  imageAlt: z.string().trim().min(1).max(220),
  imageAssetId: z.string().uuid().optional(),
  pullQuote: z.string().trim().max(400).optional(),
  sectionImages: z
    .array(
      z.object({
        src: safeUrlSchema,
        alt: z.string().trim().min(1).max(220),
      }),
    )
    .max(12)
    .optional(),
  careersBannerImage: safeUrlSchema.optional(),
  hubBannerImage: safeUrlSchema.optional(),
  graphicLines: z.tuple([z.string().max(40), z.string().max(40)]).optional(),
  highlights: z.array(z.string().trim().min(1).max(360)).max(12),
  paragraphs: z.array(z.string().trim().min(1).max(2500)).min(1).max(40),
  downloads: z
    .array(
      z.object({
        assetId: z.string().uuid().optional(),
        label: z.string().trim().min(1).max(140),
        size: z.string().trim().min(1).max(40),
        href: safeUrlSchema.optional(),
      }),
    )
    .max(10),
  featuredOnHome: z.boolean().optional(),
  featuredRank: z.number().int().min(1).max(99).nullable().optional(),
});

export function validateCmsPayload(
  docType: CmsDocType,
  payload: unknown,
): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  let schema: z.ZodTypeAny;
  switch (docType) {
    case "chrome_theme":
      schema = cmsThemeSchema;
      break;
    case "chrome_header":
      schema = cmsHeaderSchema;
      break;
    case "chrome_footer":
      schema = cmsFooterSchema;
      break;
    case "page_home":
      schema = cmsHomePageSchema;
      break;
    case "page_campaign":
      schema = cmsCampaignSchema;
      break;
    case "area":
      schema = cmsBusinessAreaSchema;
      break;
    case "industry":
      schema = cmsIndustrySchema;
      break;
    case "product_line":
      schema = cmsProductLineSchema;
      break;
    case "partner":
      schema = cmsPartnerSchema;
      break;
    case "article":
      schema = cmsArticleSchema;
      break;
    default:
      schema = z.record(z.string(), z.unknown());
      break;
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path?.length ? `${issue.path.join(".")}: ` : "";
    return {
      ok: false,
      error: `${path}${issue?.message ?? "Invalid payload"}`,
    };
  }
  return { ok: true, data: parsed.data as Record<string, unknown> };
}
