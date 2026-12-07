import type { CmsSiteLocale } from "@/lib/cms/types";

export interface NewFreshUiDict {
  readonly home: string;
  readonly aboutUs: string;
  readonly industries: string;
  readonly products: string;
  readonly stories: string;
  readonly newsMedia: string;
  readonly whereToBuy: string;
  readonly contact: string;
  readonly businessAreas: string;
  readonly solutions: string;
  readonly services: string;
  readonly resources: string;
  readonly brandShort: string;
  readonly explore: string;
  readonly close: string;
  readonly selectRegionTitle: string;
  readonly selectRegionSub: string;
  readonly globalWebsite: string;
  readonly globalLabel: string;
  readonly switchToLangLabel: string;
  readonly switchTargetLocale: "zh" | "en";
  readonly popularSearches: string;
  readonly popularLinks: string;
  readonly searchPlaceholder: string;
  readonly searchSubmit: string;
  readonly viewAllIndustries: string;
  readonly industryHeroEyebrow: string;
  readonly industryHeroTitle: string;
  readonly industryHeroSub: string;
  readonly industryHeroCta: string;
  readonly industryIntroH2: string;
  readonly industryIntroBody: string;
  readonly industryGridH2: string;
  readonly industryGridSub: string;
  readonly industryGridLead: string;
  readonly industryDetailEyebrow: string;
  readonly contactExpertCta: string;
  readonly findPartnerCta: string;
  readonly solutionsForPrefix: string;
  readonly solutionsForSuffix: string;
  readonly areaEyebrow: string;
  readonly exploreOfferingsCta: string;
  readonly contactSalesCta: string;
  readonly getInTouchCta: string;
  readonly productTabs: {
    readonly overview: string;
    readonly benefits: string;
    readonly gallery: string;
    readonly technicalData: string;
    readonly relatedContent: string;
    readonly relatedOffering: string;
    readonly videos: string;
    readonly downloads: string;
    readonly nextSteps: string;
  };
  readonly keyBenefitsH2: string;
  readonly imageGalleryH2: string;
  readonly technicalDataH2: string;
  readonly relatedContentH2: string;
  readonly relatedOfferingH2: string;
  readonly videosH2: string;
  readonly downloadsH2: string;
  readonly connectedModelsTitle: string;
  readonly syncedCatalogueBadge: string;
  readonly downloadFilterAll: string;
  readonly downloadFilterPopular: string;
  readonly downloadCategories: Record<string, string>;
  readonly downloadsNotLoggedIn: string;
  readonly downloadsLogin: string;
  readonly downloadSummaryPrefix: string;
  readonly showMore: string;
  readonly showLess: string;
  readonly queuedLabel: string;
  readonly nextStepsH2: string;
  readonly nextStepsSub: string;
  readonly configureProductCta: string;
  readonly mediaHeroEyebrow: string;
  readonly mediaHeroTitle: string;
  readonly mediaContactsCta: string;
  readonly annualReportCta: string;
  readonly subscribePressCta: string;
  readonly latestReleaseCta: string;
  readonly pressReleasesH2: string;
  readonly pressTabs: {
    readonly group: string;
    readonly trade: string;
    readonly adhoc: string;
  };
  readonly allPressReleases: string;
  readonly shareArticle: string;
  readonly copyLink: string;
  readonly copied: string;
  readonly mediaRelationsTitle: string;
  readonly corporateOfficeTitle: string;
  readonly phoneLabel: string;
  readonly secondaryPhoneLabel: string;
  readonly emailLabel: string;
  readonly storiesHubH2: string;
  readonly storiesHubBody: string;
  readonly storiesHubCta: string;
  readonly wtbTitle: string;
  readonly wtbLead: string;
  readonly wtbCountryLabel: string;
  readonly wtbSearchLabel: string;
  readonly wtbSearchPlaceholder: string;
  readonly wtbUseLocation: string;
  readonly wtbFindCta: string;
  readonly wtbShowAllPrefix: string;
  readonly wtbFiltersH2: string;
  readonly wtbFiltersSub: string;
  readonly wtbProductType: string;
  readonly wtbProductLine: string;
  readonly wtbExpertise: string;
  readonly wtbApply: string;
  readonly wtbClear: string;
  readonly wtbResultCountPrefix: string;
  readonly wtbNoMatch: string;
  readonly wtbResetFilters: string;
  readonly wtbAddress: string;
  readonly wtbProducts: string;
  readonly wtbChannelType: string;
  readonly contactHeroEyebrow: string;
  readonly contactHeroTitle: string;
  readonly contactHeroSub: string;
  readonly contactFormTitle: string;
  readonly contactFormSub: string;
  readonly contactSubmit: string;
  readonly contactSubmitting: string;
  readonly contactSuccessTitle: string;
  readonly contactSuccessBody: string;
  readonly contactAnotherCta: string;
  readonly customersStripEyebrow: string;
  readonly customersStripHeading: string;
  readonly customersStripSub: string;
  readonly campaignGlobalEyebrow: string;
  readonly campaignFollowNewsroom: string;
  readonly campaignFollowStories: string;
  readonly campaignFollowContact: string;
  readonly viewAllStories: string;
  readonly viewAllNews: string;
}

const EN_DICT: NewFreshUiDict = {
  home: "Home",
  aboutUs: "About us",
  industries: "Industries",
  products: "Products",
  stories: "Stories",
  newsMedia: "News & Media",
  whereToBuy: "Service Network",
  contact: "Contact",
  businessAreas: "Solutions",
  solutions: "Solutions",
  services: "Services",
  resources: "Resources",
  brandShort: "HSM Sensors",
  explore: "Explore HSM",
  close: "Close",
  selectRegionTitle: "SELECT LANGUAGE OR REGION",
  selectRegionSub: "HSM Sensors supports industrial plants across China and global export markets",
  globalWebsite: "HSM Sensors Global",
  globalLabel: "Language",
  switchToLangLabel: "中文",
  switchTargetLocale: "zh",
  popularSearches: "Popular searches",
  popularLinks: "Popular destinations",
  searchPlaceholder: "Search HSM wireless sensors, IEM-Cloud, Ex ia, flow & level...",
  searchSubmit: "Search",
  viewAllIndustries: "Explore all industries",
  industryHeroEyebrow: "INDUSTRIES WE SERVE",
  industryHeroTitle: "INDUSTRIES WE SAFEGUARD",
  industryHeroSub: "Wireless Sensing. AI Diagnostics. Zero Unplanned Downtime.",
  industryHeroCta: "Read engineering stories",
  industryIntroH2: "FROM EXPLOSION-PROOF REFINERIES TO POWER AUXILIARIES",
  industryIntroBody:
    "Combining Ex ia intrinsically safe wireless vibration-temperature sensors, HSM IEM-Cloud AI diagnostics, and 66 process measurement instruments, we help industrial plants eliminate unplanned stops and transition cleanly from reactive repairs to predictive maintenance.",
  industryGridH2: "OUR INDUSTRY EXPERTISE",
  industryGridSub: "See HSM Sensors in your industry",
  industryGridLead:
    "Over 180,000 sensors deployed across 80,000+ rotating machines and process lines in 18 industrial sectors.",
  industryDetailEyebrow: "INDUSTRY SOLUTIONS",
  contactExpertCta: "Request pilot survey",
  findPartnerCta: "Regional service network",
  solutionsForPrefix: "SOLUTIONS FOR ",
  solutionsForSuffix: "",
  areaEyebrow: "CORE CAPABILITY",
  exploreOfferingsCta: "Explore flagship systems",
  contactSalesCta: "Request technical brief",
  getInTouchCta: "Get in touch with us",
  productTabs: {
    overview: "Overview",
    benefits: "Key benefits",
    gallery: "Image gallery",
    technicalData: "Technical data",
    relatedContent: "Application stories",
    relatedOffering: "Related systems",
    videos: "Videos",
    downloads: "Downloads & certs",
    nextSteps: "Next steps",
  },
  keyBenefitsH2: "KEY ENGINEERING BENEFITS",
  imageGalleryH2: "PRODUCT & FIELD GALLERY",
  technicalDataH2: "TECHNICAL SPECIFICATIONS",
  relatedContentH2: "APPLICATION STORIES",
  relatedOfferingH2: "RELATED SYSTEMS",
  videosH2: "SYSTEM VIDEO",
  downloadsH2: "DATASHEETS & CERTIFICATES",
  connectedModelsTitle: "Connected HSM Sensor Models (Live 66-SKU PIM Catalogue)",
  syncedCatalogueBadge: "Synced from HSM PIM",
  downloadFilterAll: "Show all",
  downloadFilterPopular: "Popular documents",
  downloadCategories: {
    Brochure: "Brochure",
    Certificate: "Certificate",
    "Data sheet": "Data sheet",
    Manual: "Manual",
    Drawing: "Drawing",
  },
  downloadsNotLoggedIn: "Need full CAD/STEP or explosion-proof test reports?",
  downloadsLogin: "Request via Engineer Desk",
  downloadSummaryPrefix: "Summary: ",
  showMore: "(Show more)",
  showLess: "(Show less)",
  queuedLabel: "Requested",
  nextStepsH2: "READY TO DEPLOY A PILOT PACKAGE?",
  nextStepsSub:
    "Book an on-site machine survey (6–30 monitoring points) or request factory-direct datasheets and quotation from our Xiamen engineering team.",
  configureProductCta: "Request pilot survey",
  mediaHeroEyebrow: "NEWSROOM & TECHNICAL BRIEFINGS",
  mediaHeroTitle: "NEWS & MEDIA",
  mediaContactsCta: "Engineering & media desk",
  annualReportCta: "Certifications & quality",
  subscribePressCta: "Request product catalogue",
  latestReleaseCta: "CQC Dual Ex ia Certification",
  pressReleasesH2: "LATEST HSM SENSORS ANNOUNCEMENTS",
  pressTabs: {
    group: "Company",
    trade: "Products & Pilots",
    adhoc: "Certifications & Milestones",
  },
  allPressReleases: "All announcements",
  shareArticle: "Share this article",
  copyLink: "Copy link",
  copied: "Copied",
  mediaRelationsTitle: "Sales & Engineering Desk",
  corporateOfficeTitle: "Xiamen R&D & Manufacturing Center",
  phoneLabel: "Manager Wang",
  secondaryPhoneLabel: "Manager Wu",
  emailLabel: "Email",
  storiesHubH2: "DISCOVER MORE PREDICTIVE MAINTENANCE STORIES",
  storiesHubBody:
    "See how leading chemical, coal, power, pharmaceutical, and metallurgy plants cut unplanned downtime with HSM Sensors and HSM IEM-Cloud.",
  storiesHubCta: "Explore News & Stories",
  wtbTitle: "SERVICE NETWORK & WHERE TO BUY",
  wtbLead:
    "Factory-direct engineering from our Xiamen R&D center backed by regional field-commissioning hubs across China and global export technical support.",
  wtbCountryLabel: "Select region or country",
  wtbSearchLabel: "Search by city, region, or application focus",
  wtbSearchPlaceholder: "Search city or product line...",
  wtbUseLocation: "Find nearest Xiamen / China hub",
  wtbFindCta: "Find Service Hubs",
  wtbShowAllPrefix: "Show all service centers",
  wtbFiltersH2: "Filters",
  wtbFiltersSub: "Select capabilities and click Apply",
  wtbProductType: "Product Category",
  wtbProductLine: "System Family",
  wtbExpertise: "Service Capability",
  wtbApply: "Apply",
  wtbClear: "Clear",
  wtbResultCountPrefix: "Service Locations: ",
  wtbNoMatch: "No service center matched the selected filters.",
  wtbResetFilters: "Reset filters",
  wtbAddress: "Address",
  wtbProducts: "Supported Systems",
  wtbChannelType: "Service Scope",
  contactHeroEyebrow: "DIRECT ENGINEERING SUPPORT",
  contactHeroTitle: "CONTACT HSM SENSORS",
  contactHeroSub:
    "Direct factory engineering in Xiamen — request pilot surveys, CQC explosion-proof certificates, custom ranges, and datasheets.",
  contactFormTitle: "SUBMIT YOUR TECHNICAL INQUIRY",
  contactFormSub:
    "Tell us about your rotating equipment, process media, explosion-proof zone, or monitoring points. Our engineers respond within 1 business day.",
  contactSubmit: "Submit inquiry",
  contactSubmitting: "Submitting...",
  contactSuccessTitle: "Inquiry received by HSM Sensors",
  contactSuccessBody:
    "Our Xiamen application engineering team has logged your request and will contact you shortly.",
  contactAnotherCta: "Submit another inquiry",
  customersStripEyebrow: "TRUSTED ACROSS MISSION-CRITICAL INDUSTRY",
  customersStripHeading: "PROVEN AT LEADING INDUSTRIAL ENTERPRISES",
  customersStripSub:
    "Over 180,000 sensors deployed across chemical, energy, coal, power, automotive, biopharma, and metallurgy leaders.",
  campaignGlobalEyebrow: "MANUFACTURING & COMPLIANCE",
  campaignFollowNewsroom: "Newsroom",
  campaignFollowStories: "Case Stories",
  campaignFollowContact: "Contact Engineers",
  viewAllStories: "Explore all stories",
  viewAllNews: "View all news",
};

const ZH_DICT: NewFreshUiDict = {
  home: "首页",
  aboutUs: "关于海思迈",
  industries: "行业方案",
  products: "核心产品",
  stories: "深度案例",
  newsMedia: "新闻动态",
  whereToBuy: "服务网点",
  contact: "联系我们",
  businessAreas: "业务板块",
  solutions: "行业方案",
  services: "技术服务",
  resources: "资料下载",
  brandShort: "海思迈传感",
  explore: "探索海思迈",
  close: "关闭",
  selectRegionTitle: "选择语言或地区",
  selectRegionSub: "海思迈传感服务全国上千家工业企业及全球外贸客户",
  globalWebsite: "海思迈传感官网",
  globalLabel: "当前语言",
  switchToLangLabel: "EN",
  switchTargetLocale: "en",
  popularSearches: "热门搜索",
  popularLinks: "快捷直达",
  searchPlaceholder: "搜索无线温振、HSM IEM-Cloud、本安防爆、流量/液位传感器...",
  searchSubmit: "搜索",
  viewAllIndustries: "查看全部行业方案",
  industryHeroEyebrow: "行业解决方案",
  industryHeroTitle: "赋能千行百业 · 设备零非停",
  industryHeroSub: "无线免布线传感 · AI 预测性维护 · 工业过程全栈测量",
  industryHeroCta: "阅读工业智维案例",
  industryIntroH2: "从本安防爆化工装置到电厂辅机与洗选煤线",
  industryIntroBody:
    "海思迈传感融合 Ex ia 气尘双本安防爆无线温振传感器、HSM IEM-Cloud 工业 AI 诊断平台与 66 款成熟工业过程仪表，帮助企业以极低改造成本实现旋转设备与工艺管线在线监测，彻底告别抢修式非计划停机。",
  industryGridH2: "深耕工业现场",
  industryGridSub: "探索海思迈在您所在行业的落地实践",
  industryGridLead:
    "累计部署 180,000+ 台传感器、守护 80,000+ 台关键机台、沉淀 10,000+ 故障诊断闭环案例。",
  industryDetailEyebrow: "行业定制方案",
  contactExpertCta: "预约现场试点勘测",
  findPartnerCta: "查找区域服务网点",
  solutionsForPrefix: "",
  solutionsForSuffix: " · 专属传感与智维方案",
  areaEyebrow: "核心业务板块",
  exploreOfferingsCta: "查看核心产品系统",
  contactSalesCta: "获取技术方案与报价",
  getInTouchCta: "联系工程师团队",
  productTabs: {
    overview: "产品概览",
    benefits: "核心优势",
    gallery: "产品与现场图集",
    technicalData: "技术规格参数",
    relatedContent: "行业应用案例",
    relatedOffering: "关联配套系统",
    videos: "系统演示视频",
    downloads: "规格书与认证下载",
    nextSteps: "预约试点与选型",
  },
  keyBenefitsH2: "核心工程优势",
  imageGalleryH2: "产品与现场实拍图集",
  technicalDataH2: "关键技术规格对照",
  relatedContentH2: "典型行业应用案例",
  relatedOfferingH2: "关联配套系统",
  videosH2: "系统演示视频",
  downloadsH2: "规格书、方案与防爆认证资料",
  connectedModelsTitle: "已联动海思迈现役传感器型号（66-SKU 产品库实时同步）",
  syncedCatalogueBadge: "实时同步自产品中心",
  downloadFilterAll: "全部资料",
  downloadFilterPopular: "常用推荐",
  downloadCategories: {
    Brochure: "产品手册",
    Certificate: "防爆与体系证书",
    "Data sheet": "技术规格书",
    Manual: "操作指南",
    Drawing: "安装与尺寸图",
  },
  downloadsNotLoggedIn: "需要完整 3D 图纸、试点报价或防爆证原件扫描件？",
  downloadsLogin: "联系工程师快速获取",
  downloadSummaryPrefix: "内容简介：",
  showMore: "（展开）",
  showLess: "（收起）",
  queuedLabel: "已提交申请",
  nextStepsH2: "准备开启 6–30 点现场健康监测试点？",
  nextStepsSub:
    "欢迎预约海思迈厦门研发工程团队进行现场点位勘测，获取定制防爆选型方案、产品规格书及出厂直供报价。",
  configureProductCta: "申请现场试点勘测",
  mediaHeroEyebrow: "海思迈新闻与技术发布中心",
  mediaHeroTitle: "新闻动态与技术洞察",
  mediaContactsCta: "联系研发与商务团队",
  annualReportCta: "查看资质与防爆认证",
  subscribePressCta: "索取完整产品画册",
  latestReleaseCta: "CQC 气尘双本安防爆认证",
  pressReleasesH2: "海思迈传感最新动态",
  pressTabs: {
    group: "企业动态",
    trade: "新品与试点方案",
    adhoc: "资质认证与里程碑",
  },
  allPressReleases: "返回全部动态",
  shareArticle: "分享本文",
  copyLink: "复制链接",
  copied: "已复制",
  mediaRelationsTitle: "商务与工程咨询专线",
  corporateOfficeTitle: "厦门研发与智造中心",
  phoneLabel: "王经理",
  secondaryPhoneLabel: "吴经理",
  emailLabel: "官方邮箱",
  storiesHubH2: "探索更多工业预测性维护实战案例",
  storiesHubBody:
    "深入了解化工、石化、电力、煤炭、生物医药与冶金头部企业如何依托海思迈传感与 HSM IEM-Cloud 平台实现降本增效与零非停运行。",
  storiesHubCta: "进入新闻与案例中心",
  wtbTitle: "服务网点与原厂直供网络",
  wtbLead:
    "以厦门集美研发与生产基地为核心，辐射全国六大工业区现场勘测与交付团队，并面向海外提供英文选型与出口技术支持。",
  wtbCountryLabel: "选择国家或大区",
  wtbSearchLabel: "按城市、区域或应用产品检索",
  wtbSearchPlaceholder: "输入城市、行业或传感器系列...",
  wtbUseLocation: "定位厦门总部研发中心",
  wtbFindCta: "查询服务网点",
  wtbShowAllPrefix: "查看全部服务网点",
  wtbFiltersH2: "条件筛选",
  wtbFiltersSub: "勾选后点击“应用筛选”查看结果",
  wtbProductType: "产品大类",
  wtbProductLine: "核心产品线",
  wtbExpertise: "服务能力",
  wtbApply: "应用筛选",
  wtbClear: "清空",
  wtbResultCountPrefix: "匹配服务网点：",
  wtbNoMatch: "未找到符合当前筛选条件的服务网点。",
  wtbResetFilters: "重置全部筛选",
  wtbAddress: "网点地址",
  wtbProducts: "支持产品范围",
  wtbChannelType: "服务类型",
  contactHeroEyebrow: "厦门原厂工程直连",
  contactHeroTitle: "联系海思迈传感",
  contactHeroSub:
    "欢迎预约无线温振试点勘测、索取 CQC 防爆合格证与产品规格书，或定制特殊量程与过程接口。",
  contactFormTitle: "提交您的工程与选型需求",
  contactFormSub:
    "请告知您的监测设备类型（机泵/风机/选煤筛等）、防爆区域等级或过程参数要求，海思迈工程师将在 1 个工作日内响应。",
  contactSubmit: "提交咨询需求",
  contactSubmitting: "正在提交...",
  contactSuccessTitle: "海思迈传感已收到您的咨询",
  contactSuccessBody:
    "我们的厦门应用工程师团队已登记您的需求，将尽快通过电话或邮件与您联系。",
  contactAnotherCta: "继续提交新需求",
  customersStripEyebrow: "深获行业头部企业信赖",
  customersStripHeading: "服务全国上千家工业领军企业",
  customersStripSub:
    "覆盖化工、煤炭、电力、汽车制造、生物医药与有色冶金六大核心领域，累计部署 180,000+ 台工业传感器。",
  campaignGlobalEyebrow: "研发制造与权威合规",
  campaignFollowNewsroom: "新闻中心",
  campaignFollowStories: "客户案例",
  campaignFollowContact: "联系工程师",
  viewAllStories: "查看全部案例",
  viewAllNews: "查看全部动态",
};

export function getNewFreshUiDict(locale: CmsSiteLocale): NewFreshUiDict {
  return locale === "zh" ? ZH_DICT : EN_DICT;
}
