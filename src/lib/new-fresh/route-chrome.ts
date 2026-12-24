import { translate } from '@/lib/new-fresh/translate';
import type { BreadcrumbItem } from "@/app/new/components/footer";
import type { HeaderSubNavConfig } from "@/app/new/components/header";
import type { CmsSiteLocale } from "@/lib/cms/types";
import {
  getBusinessArea,
  getIndustryDetail,
  getPressRelease,
  getProductLine,
  getStoryArticle,
} from "./subpages-data";
import { getNewFreshUiDict } from "./ui-i18n";

export interface ResolvedNewFreshChrome {
  readonly subNav?: HeaderSubNavConfig;
  readonly breadcrumbs?: readonly BreadcrumbItem[];
}

const INDUSTRY_ZH_NAMES: Record<string, string> = {
  chemical: "化工与工艺装置",
  "oil-gas": "石油石化与管网",
  "power-generation": "电力辅机与发电",
  mining: "煤炭、洗选与矿山",
  metals: "冶金与有色金属",
  "life-sciences": "生物医药与洁净厂房",
  automotive: "汽车制造与装配",
  "data-centers": "数据中心与冷机",
  "food-beverage": "食品饮料与卫生产线",
  "pulp-paper": "造纸与制浆产线",
  cement: "水泥与建材装备",
  battery: "新能源锂电制造",
  buildings: "智慧楼宇与暖通空调",
  marine: "船舶动力与海工",
  ports: "港口起重与散货码头",
  railway: "轨道交通与机车",
  printing: "印刷与包装机械",
  solar: "光伏与风电新能源",
};

const AREA_ZH_NAMES: Record<string, string> = {
  electrification: "无线温振与 PHM 智维",
  automation: "HSM IEM-Cloud AI 诊断平台",
  motion: "流量与液位过程传感",
  "power-conversion-control": "压力与温度精密测量",
  "renewable-power": "本安防爆与激光气体安全",
  robotics: "位移、光电与工业物联网",
};

const PRODUCT_ZH_SHORT: Record<string, string> = {
  gofa: "HSM-WZ Ultra 宽频无线温振",
  "emax-3": "HSMWZ-LR01 LoRa 温振套装",
  genix: "HSM IEM-Cloud AI 诊断平台",
  azipod: "HSM-WZ Split 分体超高振系列",
  "digital-powertrain": "HSM 工业过程传感全系",
};

const STORY_ZH_TITLES: Record<string, string> = {
  "workforce-for-energy-resilience": "无线免布线 + AI 诊断：如何消除化工与石化机泵群非计划停机",
  "learn-connect-grow-career-development": "选煤筛分体传感与电厂辅机补盲：严苛工业现场的可靠性实践",
  "energy-resilience-and-decarbonization": "从本安防爆取证到全厂闭环：构建自主可控的设备健康管理体系",
};

export function resolveNewFreshChrome(
  pathname: string,
  locale: CmsSiteLocale = "en",
  routes?: Record<string, string>,
  brand?: string,
): ResolvedNewFreshChrome {
  const clean = pathname.replace(/\/+$/, "") || "/new";
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";

  const storyPath = routes ? Object.keys(routes).find(path => path.startsWith("/new/stories/")) : "/new/stories/workforce-for-energy-resilience";
  if (routes && /^\/new\/(products|areas|industries|news|stories)\//.test(clean) && !routes[clean]) return {};
  const globalLinks = [
    { key: "about", label: ui.aboutUs, href: "/new/engineered-to-outrun" },
    { key: "industries", label: ui.industries, href: "/new/industries" },
    { key: "products", label: ui.products, href: "/new/products" },
    { key: "stories", label: ui.stories, href: storyPath ?? "/new/media" },
    { key: "media", label: ui.newsMedia, href: "/new/media" },
    { key: "wtb", label: ui.whereToBuy, href: "/new/where-to-buy" },
  ];

  const makeGlobalSubNav = (activeKey: string, pageTitleBar?: string): HeaderSubNavConfig => ({
    sectionTitle: brand ?? ui.brandShort,
    sectionHref: "/new",
    links: globalLinks.filter(item => {
      if (item.key === "stories") return Boolean(storyPath);
      return item.key !== "about" || !routes || Boolean(routes[item.href]);
    }).map((item) => ({
      label: item.label,
      href: item.href,
      active: item.key === activeKey,
    })),
    pageTitleBar,
  });

  if (clean === "/new") {
    return {};
  }

  if (clean === "/new/industries") {
    return {
      subNav: makeGlobalSubNav("industries"),
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.industries },
      ],
    };
  }

  if (clean.startsWith("/new/industries/")) {
    const slug = clean.slice("/new/industries/".length);
    const data = getIndustryDetail(slug);
    const label = (isZh && INDUSTRY_ZH_NAMES[slug]) || routes?.[clean] || data.name;
    return {
      subNav: makeGlobalSubNav("industries"),
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.industries, href: "/new/industries" },
        { label },
      ],
    };
  }

  if (clean.startsWith("/new/areas/")) {
    const slug = clean.slice("/new/areas/".length);
    const area = getBusinessArea(slug);
    const areaLabel = (isZh && AREA_ZH_NAMES[slug]) || routes?.[clean] || area.name;
    return {
      subNav: {
        sectionTitle: areaLabel,
        sectionHref: clean,
        links: [
          { label: ui.products, href: "/new/products", active: true },
          { label: ui.industries, href: "/new/industries" },
          { label: ui.newsMedia, href: "/new/media" },
          { label: ui.whereToBuy, href: "/new/where-to-buy" },
        ],
      },
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.businessAreas, href: "/new/industries" },
        { label: areaLabel },
      ],
    };
  }

  if (clean === "/new/products") {
    return {
      subNav: makeGlobalSubNav("products"),
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.products },
      ],
    };
  }

  if (clean.startsWith("/new/products/models/")) {
    const label = routes?.[clean];
    if (!label) return {};
    return { subNav: makeGlobalSubNav("products"), breadcrumbs: [
      { label: ui.home, href: "/new" }, { label: ui.products, href: "/new/products" }, { label },
    ] };
  }

  if (clean.startsWith("/new/products/")) {
    const slug = clean.slice("/new/products/".length);
    const product = getProductLine(slug);
    const areaSlug = product.areaHref.split("/").pop() ?? "electrification";
    const areaLabel = isZh ? AREA_ZH_NAMES[areaSlug] ?? product.areaName : translate(locale, product.areaName);
    const shortTitle = (isZh && PRODUCT_ZH_SHORT[slug]) || routes?.[clean] || product.shortTitle;
    return {
      subNav: {
        sectionTitle: areaLabel,
        sectionHref: product.areaHref,
        links: [
          { label: ui.products, href: "/new/products", active: true },
          { label: ui.solutions, href: "/new/industries" },
          { label: ui.services, href: "/new/where-to-buy" },
          { label: ui.resources, href: "/new/media" },
        ],
        pageTitleBar: shortTitle,
      },
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.products, href: "/new/products" },
        { label: shortTitle },
      ],
    };
  }

  if (clean.startsWith("/new/stories/")) {
    const slug = clean.slice("/new/stories/".length);
    const story = getStoryArticle(slug);
    const title = (isZh && STORY_ZH_TITLES[slug]) || routes?.[clean] || story.title;
    return {
      subNav: makeGlobalSubNav("stories", title),
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.stories, href: storyPath ?? "/new/media" },
        { label: title },
      ],
    };
  }

  if (clean === "/new/media") {
    return {
      subNav: makeGlobalSubNav("media"),
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.newsMedia },
      ],
    };
  }

  if (clean.startsWith("/new/news/")) {
    const slug = clean.slice("/new/news/".length);
    const pr = getPressRelease(slug);
    return {
      subNav: makeGlobalSubNav("media"),
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.newsMedia, href: "/new/media" },
        { label: isZh ? "新闻详情" : routes?.[clean] ?? pr.title },
      ],
    };
  }

  if (clean === "/new/engineered-to-outrun") {
    return {
      subNav: makeGlobalSubNav("about"),
      breadcrumbs: [
        { label: ui.aboutUs, href: "/new/engineered-to-outrun" },
        { label: isZh ? "精感智维 · 零非停运行" : translate(locale, "Sense Deeper. Run Longer.") },
      ],
    };
  }

  if (clean === "/new/where-to-buy") {
    return {
      subNav: makeGlobalSubNav("wtb"),
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.whereToBuy },
      ],
    };
  }

  if (clean === "/new/search") {
    return { breadcrumbs: [{ label: ui.home, href: "/new" }, { label: isZh ? "站内搜索" : translate(locale, "Site search") }] };
  }

  if (clean === "/new/contact") {
    return {
      subNav: makeGlobalSubNav("about"),
      breadcrumbs: [
        { label: ui.home, href: "/new" },
        { label: ui.contact },
      ],
    };
  }

  return {};
}
