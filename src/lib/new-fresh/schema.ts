/**
 * Typed block-based schema mirroring ABB's AEM Sites home-template architecture.
 * Designed so Phase 2 CMS (Page Builder + Content Feeds + Asset Presets) can
 * hydrate this exact contract without changing a single frontend component.
 */

export interface CtaLink {
  readonly label: string;
  readonly href: string;
  readonly external?: boolean;
}

export interface MegaMenuHighlight {
  readonly eyebrow: string;
  readonly title: string;
  readonly body: string;
  readonly href: string;
}

export interface MegaMenuCategory {
  readonly id: string;
  readonly label: string;
  readonly lead: string;
  readonly highlights?: readonly MegaMenuHighlight[];
  readonly links?: readonly { readonly label: string; readonly href: string }[];
}

export interface RegionCountry {
  readonly name: string;
  readonly languages: readonly { readonly label: string; readonly href: string }[];
}

export interface RegionGroup {
  readonly id: string;
  readonly label: string;
  readonly countries: readonly RegionCountry[];
}

export interface SearchData {
  readonly placeholder: string;
  readonly popularSearches: readonly string[];
  readonly popularLinks: readonly {
    readonly title: string;
    readonly description: string;
    readonly href: string;
  }[];
}

export interface HeaderData {
  readonly brandName: string;
  readonly logoSrc: string;
  readonly exploreLabel: string;
  readonly closeLabel: string;
  readonly portalHref: string;
  readonly megaMenuCategories: readonly MegaMenuCategory[];
  readonly megaMenuFooterLinks: readonly CtaLink[];
  readonly search: SearchData;
  readonly regions: readonly RegionGroup[];
}

export interface HeroPromoBlock {
  readonly type: "pageheaderpromo";
  readonly eyebrow: string;
  readonly headline: string;
  readonly subtitle: string;
  readonly cta: CtaLink;
  readonly videoSrc: string;
  readonly posterSrc: string;
}

export interface IndustryCardItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly href: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface IndustriesCarouselBlock {
  readonly type: "linkscarousel";
  readonly heading: string;
  readonly subtitle: string;
  readonly cta: CtaLink;
  readonly items: readonly IndustryCardItem[];
}

export interface ContentHighlightItem {
  readonly id: string;
  readonly tabLabel: string;
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface ContentHighlightsBlock {
  readonly type: "contenthighlights";
  readonly heading: string;
  readonly subtitle: string;
  readonly items: readonly ContentHighlightItem[];
}

export interface StoryItem {
  readonly id: string;
  readonly kind: string;
  readonly dateLabel: string;
  readonly title: string;
  readonly excerpt: string;
  readonly href: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface StoriesGridBlock {
  readonly type: "articlespromo";
  readonly heading: string;
  readonly cta: CtaLink;
  readonly featured: StoryItem;
  readonly secondary: readonly [StoryItem, StoryItem];
}

export interface NewsItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly dateIso: string;
  readonly href: string;
  readonly imageSrc?: string;
  readonly imageAlt: string;
  /** Optional stylized graphic card (replaces red-branded press graphic with blue theme). */
  readonly graphicLines?: readonly [string, string];
}

export interface NewsGridBlock {
  readonly type: "newsgridpromo";
  readonly heading: string;
  readonly cta: CtaLink;
  readonly items: readonly NewsItem[];
}

export interface TechShowcaseItem {
  readonly id: string;
  readonly tabLabel: string;
  readonly title: string;
  readonly description: string;
  readonly cta: CtaLink;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface TechShowcaseBlock {
  readonly type: "richcontenthighlights";
  readonly heading: string;
  readonly items: readonly TechShowcaseItem[];
}

export interface ContactCardItem {
  readonly id: string;
  readonly title: string;
  readonly cta: CtaLink;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface ContactCardsBlock {
  readonly type: "links";
  readonly heading: string;
  readonly items: readonly ContactCardItem[];
}

export interface FooterColumn {
  readonly title: string;
  readonly links: readonly CtaLink[];
}

export interface FooterData {
  readonly columns: readonly FooterColumn[];
  readonly sloganLines: readonly [string, string];
  readonly copyright: string;
  readonly legalLinks: readonly CtaLink[];
  readonly socials: readonly {
    readonly id: "facebook" | "instagram" | "linkedin" | "x" | "youtube";
    readonly label: string;
    readonly href: string;
  }[];
}

export interface NewFreshPageData {
  readonly header: HeaderData;
  readonly hero: HeroPromoBlock;
  readonly industries: IndustriesCarouselBlock;
  readonly highlights: ContentHighlightsBlock;
  readonly stories: StoriesGridBlock;
  readonly news: NewsGridBlock;
  readonly technology: TechShowcaseBlock;
  readonly contact: ContactCardsBlock;
  readonly footer: FooterData;
}
