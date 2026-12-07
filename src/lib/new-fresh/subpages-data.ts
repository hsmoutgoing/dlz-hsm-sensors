import type { NewsItem, StoryItem } from "./schema";

const R2_TIER1 = "https://hsm-media.caraicrm.com/tier1";
const R2_TIER2 = "https://hsm-media.caraicrm.com/tier2";
const R2_VIDEOS = "https://hsm-media.caraicrm.com/videos";

/* ==========================================================================
   Official HSM Sensors Contact & Corporate Identity (/new unified source)
   ========================================================================== */
export const HSM_NEW_CONTACT = {
  brandName: "HSM Sensors",
  brandNameZh: "海思迈传感",
  legalName: "HSM Sensors Technology (Xiamen) Co., Ltd.",
  legalNameZh: "海思迈（厦门）传感技术有限公司",
  primaryContact: {
    nameEn: "Manager Wang",
    nameZh: "王经理",
    phone: "+86 183 5022 6317",
    phoneHref: "tel:+8618350226317",
  },
  secondaryContact: {
    nameEn: "Manager Wu",
    nameZh: "吴经理",
    phone: "+86 136 5500 0701",
    phoneHref: "tel:+8613655000701",
  },
  email: "157583564@qq.com",
  addressEn: "Unit 502, No. 586 Hengtian Road, Jimei District, Xiamen, Fujian 361000, China",
  addressZh: "福建省厦门市集美区珩田路586号502单元",
  hoursEn: "Mon–Fri, 08:30–18:00 (GMT+8)",
  hoursZh: "周一至周五 08:30–18:00（北京时间）",
  certCode: "CQCIT26.0267X",
  exMarking: "Ex ia IIC T4 Ga · Ex ia IIIC T200 130°C Da",
} as const;

export const globalSubNavLinks = [
  { label: "About us", href: "/new/engineered-to-outrun" },
  { label: "Industries", href: "/new/industries" },
  { label: "Products", href: "/new/products" },
  { label: "Stories", href: "/new/stories/workforce-for-energy-resilience" },
  { label: "News & Media", href: "/new/media" },
  { label: "Service Network", href: "/new/where-to-buy" },
] as const;

/* ==========================================================================
   0. Verified Hub-Level Assets (Industries Hub, Media Hub, Where to Buy)
   ========================================================================== */
export const industriesHubData = {
  heroImage: `${R2_TIER2}/hub-industries-hero.jpg`,
  heroAlt: "HSM wireless vibration-temperature monitoring across industrial process pumps",
  sectorIconUrls: {} as Record<string, string>,
  news: {
    type: "newsgridpromo" as const,
    heading: "LATEST INDUSTRY PILOT & DEPLOYMENT BRIEFS",
    cta: {
      label: "View all announcements",
      href: "/new/media",
    },
    items: [
      {
        id: "ind-news-1",
        category: "CHEMICAL PILOT",
        title: "8 / 15 / 30-point Ex ia pump-farm health pilot eliminates reactive chemical shutdowns",
        dateIso: "2026-11-22",
        href: "/new/news/trade-1",
        imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
        imageAlt: "Chemical process pump manifold with HSM wireless sensors",
      },
      {
        id: "ind-news-2",
        category: "COAL WASHING",
        title: "HSM-WZ Split high-vibration sensors bring continuous visibility to coal vibrating screens",
        dateIso: "2026-11-16",
        href: "/new/news/trade-2",
        imageSrc: `${R2_TIER1}/camp-bento-coal.jpg`,
        imageAlt: "Coal washing screen and slurry pump station with split wireless monitoring",
      },
      {
        id: "ind-news-3",
        category: "POWER AUXILIARIES",
        title: "6–30 point wireless retrofit covers circulation pump and fan blind spots without altering main TSI",
        dateIso: "2026-11-08",
        href: "/new/news/trade-3",
        imageSrc: `${R2_TIER1}/camp-bento-power.jpg`,
        imageAlt: "Thermal power plant cooling tower and auxiliary pump house",
      },
      {
        id: "ind-news-4",
        category: "PETROCHEMICAL",
        title: "Zero-trenching Ex ia IIC T4 Ga monitoring protects long-cycle refinery rotating equipment",
        dateIso: "2026-10-25",
        href: "/new/news/trade-4",
        imageSrc: `${R2_TIER1}/camp-bento-petro.jpg`,
        imageAlt: "Petrochemical refinery compressor and pump line under wireless monitoring",
      },
      {
        id: "ind-news-5",
        category: "HV TEMPERATURE",
        title: "100 kV dielectric fluorescent fiber-optic sensing safeguards switchgear and data center transformers",
        dateIso: "2026-10-14",
        href: "/new/news/trade-5",
        imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
        imageAlt: "Dielectric fiber-optic temperature monitoring inside high-voltage switchgear",
      },
      {
        id: "ind-news-6",
        category: "AI DIAGNOSTICS",
        title: "HSM IEM-Cloud combines APEF filtering and bearing fault libraries across 80,000+ monitored machines",
        dateIso: "2026-10-03",
        href: "/new/news/trade-6",
        imageSrc: `${R2_TIER1}/prod-iemcloud-room.jpg`,
        imageAlt: "Plant reliability team monitoring fleet health in HSM IEM-Cloud control room",
      },
    ] satisfies NewsItem[],
  },
} as const;

export const mediaHubData = {
  heroImage: `${R2_TIER1}/camp-xiamen-lab.jpg`,
  heroAlt: "HSM Sensors Xiamen R&D, SMT manufacturing and sensor calibration center",
  mediaContacts: {
    eyebrow: "SALES & ENGINEERING DESK",
    heading: "DIRECT ENGINEERING & MEDIA CONTACTS",
    body: "Connect directly with HSM Sensors Technology (Xiamen) Co., Ltd. for on-site pilot surveys, explosion-proof certificate scans (CQCIT26.0267X), custom probe specifications, and press briefings. Manager Wang (+86 183 5022 6317) · Manager Wu (+86 136 5500 0701).",
    imageSrc: `${R2_TIER2}/hub-media-contacts.jpg`,
    imageAlt: "HSM application specialist reviewing technical brief",
    ctaLabel: "Contact Xiamen engineering desk",
    ctaHref: "/new/contact",
  },
  annualReport: {
    eyebrow: "CERTIFICATIONS & QUALITY SYSTEM",
    heading: "EXPLOSION-PROOF, CE & ISO 9001 COMPLIANCE",
    body: "Every HSM sensor is built to national and international standards — backed by CQC Dual Gas & Dust Ex ia certification (CQCIT26.0267X, GB/T 3836.1 & 3836.4-2021), EU CE conformity, ISO 9001 quality management, Xiamen Institute of Metrology calibration certificates, invention patents, and software copyrights.",
    imageSrc: `${R2_TIER1}/home-story-3.jpg`,
    imageAlt: "Compliant low-downtime industrial infrastructure powered by HSM Sensors",
    ctaLabel: "View CQC Ex ia milestone",
    ctaHref: "/new/news/news-1",
  },
} as const;

export const whereToBuyBadgeUrl = "/brand/logo.png";

/* ==========================================================================
   1. Industries Hub (18 Sectors) & ALL 18 Industry Detail Pages
      100% Authentic HSM Sensors Engineering Solutions (Zero ABB/Competitor Copy)
   ========================================================================== */
export interface IndustryDetailData {
  readonly slug: string;
  readonly name: string;
  readonly heroSubtitle: string;
  readonly heroImage: string;
  readonly heroVideo?: string;
  readonly introHeading: string;
  readonly introBody: string;
  readonly pillarsHeading?: string;
  readonly pillars?: readonly { readonly title: string; readonly body: string }[];
  readonly stats: readonly { readonly value: string; readonly label: string }[];
  readonly solutionHeading?: string;
  readonly bentoCards?: readonly {
    readonly title: string;
    readonly subtitle: string;
    readonly imageSrc: string;
    readonly href: string;
  }[];
  readonly solutionTabs: readonly {
    readonly id: string;
    readonly label: string;
    readonly title: string;
    readonly body: string;
    readonly imageSrc: string;
    readonly ctaLabel: string;
    readonly ctaHref: string;
  }[];
  readonly featuredStories?: {
    readonly heading: string;
    readonly featured: StoryItem;
    readonly secondary: readonly [StoryItem, StoryItem];
  };
}

export const industryDirectory: readonly { readonly slug: string; readonly name: string }[] = [
  { slug: "chemical", name: "Chemical" },
  { slug: "oil-gas", name: "Petrochemical & Oil/Gas" },
  { slug: "power-generation", name: "Power Generation" },
  { slug: "mining", name: "Coal & Mining" },
  { slug: "metals", name: "Metallurgy & Metals" },
  { slug: "life-sciences", name: "Biopharma & Life Sciences" },
  { slug: "automotive", name: "Automotive" },
  { slug: "data-centers", name: "Data Centers" },
  { slug: "food-beverage", name: "Food & Beverage" },
  { slug: "pulp-paper", name: "Pulp & Paper" },
  { slug: "cement", name: "Cement" },
  { slug: "battery", name: "Battery Manufacturing" },
  { slug: "buildings", name: "Buildings & HVAC" },
  { slug: "marine", name: "Marine & Offshore" },
  { slug: "ports", name: "Ports & Terminals" },
  { slug: "railway", name: "Railway" },
  { slug: "printing", name: "Printing & Packaging" },
  { slug: "solar", name: "Solar & Renewables" },
];

const detailedIndustriesMap: Record<string, IndustryDetailData> = {
  chemical: {
    slug: "chemical",
    name: "Chemical",
    heroSubtitle:
      "One fewer unplanned shutdown: Ex ia wireless vibration-temperature monitoring engineered for long-cycle chemical pump farms",
    heroImage:
      `${R2_TIER2}/ind-chemical-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-oilgas.mp4`,
    introHeading: "STANDARD PILOT PACKAGE: 8 / 15 / 30-POINT CHEMICAL PUMP HEALTH MONITORING",
    introBody:
      "Continuous chemical units face tight shutdown windows, strict hazardous-zone permitting, and dispersed process pumps where manual rounds miss sudden bearing wear. HSM Sensors deploys Ex ia IIC T4 Ga wireless triaxial vibration-temperature-acoustic nodes directly onto pump and motor bearings — streaming 262,144-point live waveforms straight to HSM IEM-Cloud without trenching armored cables. (Engineering boundary: condition monitoring supports predictive switchover and does not replace safety interlocks.)",
    pillarsHeading: "WHY CHEMICAL PLANTS CHOOSE HSM SENSORS",
    pillars: [
      {
        title: "Fewer unplanned emergency stops",
        body: "Detect bearing temperature rise, lubrication degradation, cavitation, and early outer/inner-race spalling weeks ahead of seizure.",
      },
      {
        title: "Zero-trenching hazardous-zone retrofit",
        body: "CQC certified Ex ia IIC T4 Ga / Ex ia IIIC T200 130°C Da wireless sensors bolt or bond onto running pumps inside tight turnaround windows.",
      },
      {
        title: "Traceable closed-loop maintenance",
        body: "Every alarm, FFT spectrum, and HSM IEM-Cloud AI diagnosis report creates auditable proof for pump switchover and spare-part planning.",
      },
    ],
    stats: [
      { value: "262,144", label: "Live-streamed waveform points (no slow flash buffering wait) for instant fault diagnosis" },
      { value: "24 / 12.8 kHz", label: "Z-axis / XY ultra-wideband capture preserving early rolling-element bearing impact energy" },
      { value: "~3 Years", label: "Typical battery autonomy with 3D magnetic flux speed sensing and multi-protocol DCS/Modbus links" },
    ],
    solutionHeading: "CHEMICAL PLANT MONITORING COVERAGE",
    bentoCards: [
      {
        title: "Process pump & drive motors",
        subtitle: "HSM-WZ222-Ex wireless nodes mounted at DE/NDE bearings with 3D magnetic flux speed",
        imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
        href: "/new/products/gofa",
      },
      {
        title: "Tank farm & transfer lines",
        subtitle: "HSMWZ-LR01 LoRa 2 km wireless coverage + SUS 316L thermal flow & magnetic level gauges",
        imageSrc: `${R2_TIER1}/home-tech-lr01.jpg`,
        href: "/new/products/emax-3",
      },
      {
        title: "Corrosive media & safety gas",
        subtitle: "316L/PTFE flow switches, pressure controllers, and 0.06 s TDLAS laser methane detection",
        imageSrc: `${R2_TIER1}/home-area-exgas.jpg`,
        href: "/new/areas/renewable-power",
      },
      {
        title: "HSM IEM-Cloud diagnostic cockpit",
        subtitle: "Multi-dimensional health scoring, FFT/envelope spectra, acoustic mel-maps & AI Copilot",
        imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
        href: "/new/products/genix",
      },
    ],
    solutionTabs: [
      {
        id: "pilot-pack",
        label: "8 / 15 / 30-Pt Pilot Pack",
        title: "Rapid deployment on priority chemical pump groups",
        body: "Start with 8, 15, or 30 monitoring points on critical feed, reflux, and circulation pumps. Direct 4G CAT1 (HSM-WZ222-Ex) or private LoRaWAN (HSMWZ-LR01) goes live without disrupting DCS cabinets.",
        imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
        ctaLabel: "Explore HSM-WZ Ultra",
        ctaHref: "/new/products/gofa",
      },
      {
        id: "wideband",
        label: "262K Live Waveform & 3D Flux",
        title: "Immediate bearing & speed diagnostics without tachometer cables",
        body: "Stream 262,144-point waveforms live during alarms while 3D magnetic flux sensing tracks variable-frequency motor RPM automatically for accurate order analysis.",
        imageSrc: `${R2_TIER1}/prod-wz-ultra-highlight.jpg`,
        ctaLabel: "Explore HSM IEM-Cloud",
        ctaHref: "/new/products/genix",
      },
      {
        id: "process-instr",
        label: "Process Flow, Level & Gas",
        title: "Complete factory-direct process sensing portfolio",
        body: "Pair rotating-asset PHM with HSM 316L thermal flow switches, magnetic level transmitters, differential pressure controllers, and laser methane detectors.",
        imageSrc: `${R2_TIER1}/home-area-flowlevel.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
    ],
  },

  "oil-gas": {
    slug: "oil-gas",
    name: "Petrochemical & Oil/Gas",
    heroSubtitle:
      "Intrinsically safe wireless condition monitoring and laser methane safety across refineries, LNG and tank farms",
    heroImage: `${R2_TIER2}/ind-oilgas-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-oilgas.mp4`,
    introHeading: "PETROCHEMICAL PUMP-GROUP HEALTH PILOT FOR LONG-CYCLE REFINERY OPERATION",
    introBody:
      "Refineries and petrochemical complexes combine corrosive atmospheres, dense pipe racks, and Zone 0/1 explosion hazards where wired vibration retrofits cost a fortune in hot-work permits and cable trays. HSM Sensors provides CQC Ex ia IIC T4 Ga wireless vibration-temperature-acoustic monitoring alongside long-range TDLAS laser methane detection and wireless wellhead pressure/level telemetry.",
    pillarsHeading: "BUILT FOR HAZARDOUS PETROCHEMICAL ENVIRONMENTS",
    pillars: [
      {
        title: "Dual Gas & Dust Intrinsic Safety",
        body: "Certified Ex ia IIC T4 Ga and Ex ia IIIC T200 130°C Da under GB/T 3836.1 & 3836.4-2021 (Cert CQCIT26.0267X).",
      },
      {
        title: "Eliminate manual inspection blind spots",
        body: "24/7 threshold-triggered black-box waveform capture catches transient cavitation and seal distress between operator shifts.",
      },
      {
        title: "Unified plant & headquarters visibility",
        body: "Supports private on-premise intranet servers or cloud HSM IEM-Cloud with Modbus TCP / REST API handoff to plant SCADA.",
      },
    ],
    stats: [
      { value: "Ex ia IIC", label: "Highest gas-group intrinsic safety rating (T4 Ga) plus IP68 environmental sealing" },
      { value: "0.06 s", label: "TDLAS laser methane leak detection response time across pipelines and tank farms" },
      { value: "8/15/30", label: "Modular pump-farm pilot packages scaling cleanly across full refinery units" },
    ],
    solutionTabs: [
      {
        id: "refinery-pumps",
        label: "Refinery Pump Pilots",
        title: "Continuous protection for hot-oil, charge and transfer pumps",
        body: "Deploy HSM-WZ221-Ex / HSM-WZ222-Ex integrated sensors or HSM-WZ223 split probes for high-temperature casings and confined pipe racks.",
        imageSrc: `${R2_TIER1}/camp-bento-petro.jpg`,
        ctaLabel: "Explore HSM-WZ Ultra",
        ctaHref: "/new/products/gofa",
      },
      {
        id: "methane-safety",
        label: "Laser Methane & Field IIoT",
        title: "Remote TDLAS methane telemetry and unmanned pipeline sensing",
        body: "Detect fugitive methane leaks from tens of meters away with wearable, handheld, and explosion-proof pan-tilt TDLAS heads plus 4G/LoRa pressure transmitters.",
        imageSrc: `${R2_TIER1}/home-area-exgas.jpg`,
        ctaLabel: "Explore Ex ia & Gas Safety",
        ctaHref: "/new/areas/renewable-power",
      },
      {
        id: "ai-closure",
        label: "HSM IEM-Cloud Closure",
        title: "Standardize diagnostics across multi-unit refineries",
        body: "Replace individual guesswork with bearing fault frequency cursors, APEF filtering, and automated LLM fault reports.",
        imageSrc: `${R2_TIER1}/prod-iemcloud-room.jpg`,
        ctaLabel: "Explore HSM IEM-Cloud",
        ctaHref: "/new/products/genix",
      },
    ],
  },

  "power-generation": {
    slug: "power-generation",
    name: "Power Generation",
    heroSubtitle:
      "6–30 point auxiliary & pump blind-spot wireless retrofit packages — clear engineering boundary without altering main turbine TSI",
    heroImage: `${R2_TIER2}/ind-power-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-power.mp4`,
    introHeading: "AUXILIARY & PUMP-GROUP BLIND-SPOT RETROFIT FOR THERMAL & HYDRO PLANTS",
    introBody:
      "While main steam turbines have dedicated wired TSI racks, dozens of critical auxiliaries — circulating water pumps, boiler feedwater boosters, lube-oil pumps, induced/forced draft fans, and cooling-tower drives — remain reliant on manual patrols. HSM Sensors delivers lightweight 6–12 point pilot and 15–30 point expansion wireless packages deployable during minor maintenance outages, providing continuous vibration-temperature curves and traceable alarms.",
    pillarsHeading: "CLEAR ENGINEERING BOUNDARIES FOR POWER PLANTS",
    pillars: [
      {
        title: "Dedicated auxiliary blind-spot coverage",
        body: "Covers circulating pumps, condensate pumps, oil pumps, coal mills, and cooling-tower fans without touching main turbine TSI protection.",
      },
      {
        title: "Minimal cabling in wet pump houses",
        body: "IP68 wireless CAT1 / LoRa sensors eliminate costly conduit runs across damp pump pits and outdoor cooling-tower decks.",
      },
      {
        title: "Multi-tier dashboards for shift-to-plant teams",
        body: "Shifts operator rounds from blind walking to targeted exception verification backed by trend curves, FFT spectra, and AI reports.",
      },
    ],
    stats: [
      { value: "6–12 pts", label: "Fast-start auxiliary pilot package fitting minor outage windows cleanly" },
      { value: "100 kV", label: "Dielectric withstand of HSM fluorescent fiber-optic temperature probes in HV switchgear" },
      { value: "IP68", label: "Submersible-grade sealing engineered for humid pump rooms and outdoor cooling towers" },
    ],
    bentoCards: [
      {
        title: "Circulating & feedwater pumps",
        subtitle: "Continuous bearing vibration and temperature curves across damp pump pits",
        imageSrc: `${R2_TIER1}/camp-bento-power.jpg`,
        href: "/new/products/gofa",
      },
      {
        title: "Cooling tower & draft fans",
        subtitle: "Long-range LoRa / 4G telemetry across elevated fan gearboxes and motors",
        imageSrc: `${R2_TIER1}/home-ind-power.jpg`,
        href: "/new/products/emax-3",
      },
      {
        title: "Switchgear & transformer hotspots",
        subtitle: "100 kV dielectric fluorescent fiber-optic temperature monitoring with zero metal path",
        imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
        href: "/new/areas/power-conversion-control",
      },
      {
        title: "Plant-wide HSM IEM-Cloud",
        subtitle: "Shift, workshop, and plant-level health scoring under variable peak-shaving loads",
        imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
        href: "/new/products/genix",
      },
    ],
    solutionTabs: [
      {
        id: "aux-pilot",
        label: "Auxiliary Retrofit Kit",
        title: "6–12 point pilot scaling smoothly to 15–30+ points",
        body: "Proven across major Chinese power groups including China Huaneng and China Datang — delivering measurable condition baselines under flexible peak-shaving operation.",
        imageSrc: `${R2_TIER1}/camp-bento-power.jpg`,
        ctaLabel: "Explore HSM-WZ Ultra",
        ctaHref: "/new/products/gofa",
      },
      {
        id: "hv-fiber",
        label: "HV Fiber-Optic Temp",
        title: "Direct busbar and transformer winding hotspot sensing",
        body: "Immune to electromagnetic interference and rated to 100 kV dielectric isolation for medium- and high-voltage cubicles.",
        imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
        ctaLabel: "Explore Pressure & Temp",
        ctaHref: "/new/areas/power-conversion-control",
      },
      {
        id: "water-chem",
        label: "Boiler Water Flow & Level",
        title: "Reliable flow switches, level gauges and dissolved oxygen monitoring",
        body: "Protect cooling loops, deaerators, and steam-water chemistry with factory-direct HSM process instrumentation.",
        imageSrc: `${R2_TIER1}/home-area-flowlevel.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
    ],
  },

  mining: {
    slug: "mining",
    name: "Coal & Mining",
    heroSubtitle:
      "Split high-vibration sensors built for coal vibrating screens plus standard wireless kits for slurry pump rooms and washing lines",
    heroImage:
      `${R2_TIER2}/ind-mining-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-mining.mp4`,
    introHeading: "COAL WASHING & PUMP ROOM MONITORING: PURPOSE-BUILT SPLIT SCREEN EDITION",
    introBody:
      "Coal preparation plants punish ordinary integrated wireless sensors: high-g vibrating screens shake batteries loose and crack enclosures, while dispersed slurry pumps, crushers, and belt drives stretch small maintenance crews thin. HSM Sensors solves both cleanly — deploying armored HSM-WZ Split probes on extreme vibrating screens while covering pump rooms and fans with standard LoRaWAN / CAT1 wireless kits.",
    pillarsHeading: "WHY COAL PREPARATION PLANTS CHOOSE HSM",
    pillars: [
      {
        title: "Dedicated split sensor for vibrating screens",
        body: "Separates the rugged stainless sensing probe from the wireless collector so high-g screen excitation never damages batteries or radios.",
      },
      {
        title: "Gas & Coal-Dust Dual Ex ia Certified",
        body: "Certified Ex ia IIC T4 Ga (gas) AND Ex ia IIIC T200 130°C Da (combustible dust) — purpose-built for coal handling and washing plants.",
      },
      {
        title: "Modular pump-room & line packages",
        body: "Clear budgeting across Pump Room Kits, Washing Line Kits, and add-on Vibrating Screen Split Packs — trusted by CHN Energy, Huainan Mining, and Jingyuan Coal.",
      },
    ],
    stats: [
      { value: "Ex ia IIIC", label: "Dust explosion-proof T200 130°C Da + Gas IIC T4 Ga dual certification" },
      { value: "1 or 3 Probes", label: "HSM-WZ223 / 223-3P & HSM-WZ224 split collectors survive extreme screen vibration" },
      { value: "2 km LoRa", label: "Private LoRaWAN / LoRa 470 MHz coverage across expansive washery floors" },
    ],
    solutionTabs: [
      {
        id: "screen-split",
        label: "Vibrating Screen Split",
        title: "Engineered specifically for ultra-high-vibration coal screens",
        body: "Bolt the compact stainless probe onto exciter bearings while mounting the IP68 wireless collector safely on a static beam — catching exciter bearing wear before screen beams crack.",
        imageSrc: `${R2_TIER1}/prod-split-screen.jpg`,
        ctaLabel: "Explore HSM-WZ Split",
        ctaHref: "/new/products/azipod",
      },
      {
        id: "pump-room",
        label: "Pump Room & Belt Kit",
        title: "Unified wireless health coverage for slurry pumps and conveyors",
        body: "Standardize drainage pumps, heavy-medium slurry pumps, centrifuges, and conveyor reducers on HSMWZ-LR01 LoRa nodes and explosion-proof gateways.",
        imageSrc: `${R2_TIER1}/camp-bento-coal.jpg`,
        ctaLabel: "Explore HSMWZ-LR01",
        ctaHref: "/new/products/emax-3",
      },
      {
        id: "grinding",
        label: "Crushers, Hoists & Gas Safety",
        title: "Connected diagnostics plus laser methane leak monitoring",
        body: "Combine continuous bearing health tracking in HSM IEM-Cloud with TDLAS laser methane detection across coal bunkers and underground ventilation.",
        imageSrc:
          `${R2_TIER2}/ind-mining-tab2.jpg`,
        ctaLabel: "Explore HSM IEM-Cloud",
        ctaHref: "/new/products/genix",
      },
    ],
  },

  metals: {
    slug: "metals",
    name: "Metallurgy & Metals",
    heroSubtitle:
      "Continuous vibration, thermal and displacement monitoring across rolling mills, overhead cranes, fans and smelters",
    heroImage: `${R2_TIER2}/ind-metals-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-metals.mp4`,
    introHeading: "KEEPING HIGH-TEMPERATURE METALLURGY DRIVES & CRANES RUNNING SAFELY",
    introBody:
      "Non-ferrous smelters and steel mills run heavy-duty blowers, rolling-mill gearboxes, overhead ladle cranes, and hydraulic presses under heat, dust, and shock loads. Trusted by leading metallurgy groups including Jinchuan Group, HSM Sensors pairs high-temperature split wireless vibration sensors with precision magnetostrictive linear transducers and Pt100 probes.",
    stats: [
      { value: "-40~125°C", label: "Direct surface temperature measurement alongside triaxial vibration" },
      { value: "0.002% FS", label: "Repeatability of HSM MMS magnetostrictive transducers on rolling-mill hydraulics" },
      { value: "24/7 AI", label: "Automated gearbox and crane wheel-bearing fault detection in HSM IEM-Cloud" },
    ],
    bentoCards: [
      {
        title: "Rolling mill gearboxes & drives",
        subtitle: "24 kHz wideband gear-mesh and bearing defect monitoring",
        imageSrc: `${R2_TIER2}/ind-metals-hotroll.jpg`,
        href: "/new/products/gofa",
      },
      {
        title: "Overhead cranes & hoists",
        subtitle: "Wireless triaxial vibration & tilt monitoring on bridge and trolley bearings",
        imageSrc: `${R2_TIER2}/ind-metals-coldroll.jpg`,
        href: "/new/products/emax-3",
      },
      {
        title: "Hydraulic stroke feedback",
        subtitle: "Non-contact MMS magnetostrictive and MPS rod linear displacement sensors",
        imageSrc: `${R2_TIER1}/home-area-iot.jpg`,
        href: "/new/areas/robotics",
      },
      {
        title: "Cooling water & furnace temp",
        subtitle: "SUS 316L thermal flow switches and high-temp Pt100/Pt1000 probes up to 600 °C",
        imageSrc: `${R2_TIER1}/home-area-flowlevel.jpg`,
        href: "/new/areas/motion",
      },
    ],
    solutionTabs: [
      {
        id: "mill-phm",
        label: "Gearboxes & Cranes",
        title: "Predict gear tooth and bearing wear before strip breaks",
        body: "Deploy HSM-WZ Split or wired RS485/PoE vibration sensors on hot mill stands, dedusting fans, and overhead cranes.",
        imageSrc: `${R2_TIER2}/ind-metals-hotroll.jpg`,
        ctaLabel: "Explore HSM-WZ Split",
        ctaHref: "/new/products/azipod",
      },
      {
        id: "hydraulics",
        label: "Hydraulic Displacement",
        title: "Wear-free position feedback for heavy presses and rolls",
        body: "HSM MMS magnetostrictive and MDS draw-wire transducers deliver stable 4–20 mA / RS485 position feedback under shock.",
        imageSrc: `${R2_TIER1}/prod-process-studio.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
    ],
  },

  "life-sciences": {
    slug: "life-sciences",
    name: "Biopharma & Life Sciences",
    heroSubtitle:
      "Steam-sterilizable dissolved oxygen, pH, sanitary process sensing and cleanroom HVAC utility monitoring",
    heroImage:
      `${R2_TIER2}/ind-biopharma-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-pharma.mp4`,
    introHeading: "PRECISION SENSING FOR BIOREACTORS, CLEANROOMS AND PHARMA UTILITIES",
    introBody:
      "Trusted by leading biopharmaceutical enterprises including Yangtze River Pharmaceutical Group, Cathay Biotech, and CanSinoBIO, HSM Sensors provides 130 °C SIP-ready dissolved oxygen electrodes, solid-electrolyte pH analyzers, differential pressure cleanroom transmitters, and wireless condition monitoring for chilled-water and air-handling utilities.",
    stats: [
      { value: "130 °C", label: "Steam-sterilization rating of HSM DOG-208FA polarographic dissolved oxygen probes" },
      { value: "±100 Pa", label: "Low-range differential pressure accuracy safeguarding GMP cleanroom cascades" },
      { value: "IP68", label: "Sealed wireless monitoring for purified-water pumps and cleanroom AHU fans" },
    ],
    solutionTabs: [
      {
        id: "fermentation",
        label: "Bioreactor DO & pH",
        title: "Reliable fermentation monitoring with automatic temp compensation",
        body: "DOG200 dissolved oxygen transmitters and PHG-2091Pro Modbus pH controllers keep biological cultures right on spec.",
        imageSrc:
          `${R2_TIER2}/ind-biopharma-tab0.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
      {
        id: "cleanroom-utilities",
        label: "Cleanroom Utilities PHM",
        title: "Zero unexpected downtime on WFI pumps, chillers and AHUs",
        body: "Monitor air handlers, vacuum pumps, and chilled-water loops wirelessly with HSMWZ-LR01 and HSM IEM-Cloud.",
        imageSrc:
          `${R2_TIER2}/ind-biopharma-tab1.jpg`,
        ctaLabel: "Explore HSM IEM-Cloud",
        ctaHref: "/new/products/genix",
      },
    ],
  },

  automotive: {
    slug: "automotive",
    name: "Automotive",
    heroSubtitle:
      "Predictive maintenance for stamping presses, paint-shop blowers and compressors plus precision line position sensing",
    heroImage: `${R2_TIER2}/ind-auto-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-battery.mp4`,
    introHeading: "PROTECTING HIGH-TAKT AUTOMOTIVE PLANTS FROM UNPLANNED LINE STOPS",
    introBody:
      "In high-takt vehicle plants — including customers such as FAW Toyota and Shaanxi Auto (SHACMAN) — a single seized paint-booth blower, air compressor, or stamping-press hydraulic pump halts hundreds of vehicles per shift. HSM Sensors safeguards plant utilities with wireless vibration-temperature monitoring while supplying ultrasonic, laser displacement, and encoder feedback along assembly lines.",
    stats: [
      { value: "200 pts", label: "Synchronized wireless sensors per LoRa gateway covering stamping, body and paint shops" },
      { value: "0.05%", label: "Linearity of HSM MPS rod displacement sensors on hydraulic presses and test rigs" },
      { value: "24/7", label: "Real-time air-compressor, chiller and paint-fan diagnostics in HSM IEM-Cloud" },
    ],
    solutionTabs: [
      {
        id: "paint-utilities",
        label: "Compressors & Paint Fans",
        title: "Continuous health monitoring across critical automotive utilities",
        body: "Deploy HSM-WZ Ultra and HSMWZ-LR01 across compressed air stations, paint-shop supply/exhaust fans, and conveyor drives.",
        imageSrc: `${R2_TIER2}/ind-auto-tab0.jpg`,
        ctaLabel: "Explore HSM-WZ Ultra",
        ctaHref: "/new/products/gofa",
      },
      {
        id: "line-sensing",
        label: "Line Position & Optics",
        title: "Ultrasonic, laser displacement and load-cell feedback",
        body: "HSM UB ultrasonic sensors, HSM41 laser displacement heads, and HS101 load cells ensure repeatable stamping and assembly quality.",
        imageSrc: `${R2_TIER2}/ind-auto-tab1.jpg`,
        ctaLabel: "Explore Displacement & Optics",
        ctaHref: "/new/areas/robotics",
      },
    ],
  },

  "data-centers": {
    slug: "data-centers",
    name: "Data Centers",
    heroSubtitle:
      "Precision liquid-cooling flow, HV fiber-optic hotspot sensing and chiller vibration telemetry for AI data centers",
    heroImage: `${R2_TIER2}/ind-dc-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-datacenter.mp4`,
    introHeading: "SAFELY SCALING AI COMPUTE COOLING AND POWER AVAILABILITY",
    introBody:
      "High-density AI clusters rely on uninterrupted chilled-water circulation, cooling towers, CRAH fans, and medium-voltage switchgear. HSM Sensors unites wireless vibration-temperature monitoring on chillers and pumps, SUS 316L no-moving-part thermal flow switches on liquid-cooling loops, and 100 kV dielectric fluorescent fiber-optic temperature monitoring inside power switchgear.",
    pillarsHeading: "THREE LAYERS OF DATA CENTER PROTECTION",
    pillars: [
      {
        title: "Chiller & pump predictive health",
        body: "Wireless vibration-temperature monitoring catches bearing wear and cavitation in chilled-water pumps and cooling-tower fans early.",
      },
      {
        title: "Zero-jam liquid-cooling flow verification",
        body: "Solid-state 316L thermal flow switches confirm coolant velocity across manifolds without paddles or impellers that jam.",
      },
      {
        title: "100 kV dielectric busbar hotspot sensing",
        body: "Fluorescent fiber-optic probes measure live switchgear and transformer busbar temperatures with zero metallic creepage risk.",
      },
    ],
    stats: [
      { value: "100 kV", label: "Dielectric withstand on fluorescent fiber-optic HV switchgear temperature probes" },
      { value: "IP67/68", label: "Waterproof flow, level and wireless vibration hardware across cooling rooms" },
      { value: "24/7", label: "Continuous SCADA / Modbus / HSM IEM-Cloud thermal and mechanical visibility" },
    ],
    bentoCards: [
      {
        title: "Chilled-water pumps & towers",
        subtitle: "Wireless triaxial vibration & bearing temperature across mechanical rooms",
        imageSrc: `${R2_TIER2}/ind-dc-cooling.jpg`,
        href: "/new/products/emax-3",
      },
      {
        title: "HV switchgear hotspot sensing",
        subtitle: "Fluorescent fiber-optic probes immune to EMI inside medium-voltage bays",
        imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
        href: "/new/areas/power-conversion-control",
      },
      {
        title: "Liquid-cooling flow & pressure",
        subtitle: "316L thermal flow switches and PDD differential pressure transmitters",
        imageSrc: `${R2_TIER1}/home-area-flowlevel.jpg`,
        href: "/new/areas/motion",
      },
      {
        title: "Unified facility diagnostics",
        subtitle: "Multi-site chiller, generator and pump health cockpit in HSM IEM-Cloud",
        imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
        href: "/new/products/genix",
      },
    ],
    solutionTabs: [
      {
        id: "cooling-phm",
        label: "Chillers & Pumps PHM",
        title: "Prevent cooling-plant outages before rack temperatures spike",
        body: "Deploy HSMWZ-LR01 and HSM-WZ Ultra across primary/secondary chilled-water pumps, condensers, and CRAH blowers.",
        imageSrc: `${R2_TIER2}/ind-dc-cooling.jpg`,
        ctaLabel: "Explore HSMWZ-LR01",
        ctaHref: "/new/products/emax-3",
      },
      {
        id: "hv-fiber-dc",
        label: "HV Fiber-Optic & Flow",
        title: "Dielectric hotspot monitoring plus solid-state cooling flow switches",
        body: "Combine 100 kV fiber-optic probes inside switchgear with IP67 316L thermal flow switches on cooling distribution units.",
        imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
    ],
    featuredStories: {
      heading: "RELATED PREDICTIVE MAINTENANCE STORIES",
      featured: {
        id: "dc-story-1",
        kind: "ENGINEERING BRIEF",
        dateLabel: "THERMAL & PHM",
        title: "Combining HV fiber-optic hotspot sensing with wireless chiller monitoring",
        excerpt:
          "How continuous electrical temperature telemetry and mechanical vibration analytics protect high-density industrial and compute campuses.",
        href: "/new/stories/energy-resilience-and-decarbonization",
        imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
        imageAlt: "High-voltage switchgear fiber-optic monitoring installation",
      },
      secondary: [
        {
          id: "dc-story-2",
          kind: "SENSORS",
          dateLabel: "COOLING LOOPS",
          title: "No-moving-part 316L thermal flow switches for continuous coolant verification",
          excerpt: "Eliminate mechanical paddle jamming across critical liquid cooling manifolds.",
          href: "/new/areas/motion",
          imageSrc: `${R2_TIER1}/home-area-flowlevel.jpg`,
          imageAlt: "Stainless steel HSM thermal flow switches on cooling manifold",
        },
        {
          id: "dc-story-3",
          kind: "AI PLATFORM",
          dateLabel: "HSM IEM-CLOUD",
          title: "Centralized multi-site pump and compressor health scoring",
          excerpt: "Early anomaly alerts integrated cleanly into BMS and DCIM platforms.",
          href: "/new/products/genix",
          imageSrc: `${R2_TIER1}/prod-iemcloud-studio.jpg`,
          imageAlt: "HSM IEM-Cloud predictive maintenance AI engine",
        },
      ],
    },
  },

  "food-beverage": {
    slug: "food-beverage",
    name: "Food & Beverage",
    heroSubtitle:
      "Washdown-sealed wireless vibration monitoring, stainless thermal flow switches and sanitary level/pH sensing",
    heroImage: `${R2_TIER2}/ind-food-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-pharma.mp4`,
    introHeading: "HYGIENIC, WASHDOWN-READY SENSING FOR CONTINUOUS PRODUCTION LINES",
    introBody:
      "Food, dairy, brewing, and ingredient plants run washdown cleaning daily alongside high-speed conveyors, refrigeration compressors, and fermentation tanks. HSM Sensors delivers IP68 wireless vibration-temperature sensors for chillers and mixers alongside 316L stainless flow switches, hygienic Pt100 probes, ultrasonic fill detectors, and DO/pH instrumentation.",
    stats: [
      { value: "IP68", label: "Fully sealed washdown protection across wireless vibration and flow sensors" },
      { value: "SUS 316L", label: "Corrosion-resistant wetted stainless steel for CIP and sanitary media" },
      { value: "24/7", label: "Refrigeration compressor, agitator and bottling-line drive health monitoring" },
    ],
    solutionTabs: [
      {
        id: "washdown-phm",
        label: "Compressors & Packaging",
        title: "Keep cold-chain compressors and filling lines running non-stop",
        body: "IP68 HSMWZ-LR01 nodes monitor refrigeration compressors, pasteurizer pumps, and conveyor gearmotors without conduit clutter.",
        imageSrc: `${R2_TIER2}/ind-food-tab0.jpg`,
        ctaLabel: "Explore HSMWZ-LR01",
        ctaHref: "/new/products/emax-3",
      },
      {
        id: "sanitary-process",
        label: "Flow, Level & Fermentation",
        title: "Sanitary flow, Pt100 temperature and dissolved oxygen control",
        body: "Verify CIP circulation with 316L thermal flow switches and control brewing/dairy batches with DOG200 DO and PHG-2091Pro pH transmitters.",
        imageSrc: `${R2_TIER2}/ind-food-tab1.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
    ],
  },

  "pulp-paper": {
    slug: "pulp-paper",
    name: "Pulp & Paper",
    heroSubtitle:
      "Continuous wireless bearing diagnostics for drying cylinders, vacuum pumps and pulp refiners under steam and humidity",
    heroImage:
      `${R2_TIER2}/ind-paper-hero.jpg`,
    introHeading: "PREVENTING UNPLANNED PAPER-MACHINE BEARING FAILURES IN HUMID MILLS",
    introBody:
      "A single failed dryer-roll bearing or vacuum-pump seizure stops an entire paper machine for hours. HSM Sensors brings IP68 wireless triaxial vibration-temperature monitoring (integrated or split high-temp probes) to wet-end rolls, refiners, and stock pumps — paired with stainless level and flow instrumentation.",
    stats: [
      { value: "IP68", label: "Built to survive continuous steam, mist and pulp washdown environments" },
      { value: "-40~125°C", label: "High-temperature bearing monitoring across dryer sections and refiners" },
      { value: "262K pts", label: "Ultra-long low-speed roll waveforms resolving slow bearing fault frequencies" },
    ],
    solutionTabs: [
      {
        id: "rolls-pumps",
        label: "Rolls & Vacuum Pumps",
        title: "Catch slow-speed bearing defects on wet-end and dryer rolls",
        body: "262,144-point long waveforms resolve subtle low-RPM inner/outer race defects across stock pumps, refiners, and press rolls.",
        imageSrc:
          `${R2_TIER2}/ind-paper-tab0.jpg`,
        ctaLabel: "Explore HSM-WZ Ultra",
        ctaHref: "/new/products/gofa",
      },
      {
        id: "mill-process",
        label: "Slurry Level & Flow",
        title: "Non-jamming level and flow measurement across pulp chests",
        body: "Capacitive, microwave, and submersible level transmitters plus 316L flow sensors handle fibrous and coating slurries cleanly.",
        imageSrc:
          `${R2_TIER2}/ind-paper-tab1.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
    ],
  },

  cement: {
    slug: "cement",
    name: "Cement",
    heroSubtitle:
      "Dust-proof Ex ia IIIC wireless monitoring for raw mills, rotary kiln fans, roller presses and bucket elevators",
    heroImage:
      `${R2_TIER2}/ind-cement-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-mining.mp4`,
    introHeading: "RUGGED VIBRATION & THERMAL PROTECTION FOR DUSTY CEMENT LINES",
    introBody:
      "Cement plants operate heavy raw mills, high-temperature ID fans, grate coolers, and crushers in abrasive dust. HSM Sensors deploys IP68 dust-explosion-proof wireless vibration sensors (integrated and split probe models) alongside ultrasonic silo level and heavy-duty pressure/temperature transmitters.",
    stats: [
      { value: "IP68 / IIIC", label: "Dust-tight sealed enclosures rated for abrasive cement mill floors" },
      { value: "Split Probe", label: "HSM-WZ Split isolates radio modules from hot ID-fan and crusher casings" },
      { value: "24/7 AI", label: "Early gearbox and main-fan bearing alerts inside HSM IEM-Cloud" },
    ],
    solutionTabs: [
      {
        id: "kiln-fans",
        label: "Kiln Fans & Mills",
        title: "Protect critical high-temp ID fans and mill reducers",
        body: "Use HSM-WZ Split probes on hot fan pedestals and heavy roller presses while monitoring auxiliary blowers with HSMWZ-LR01.",
        imageSrc:
          `${R2_TIER2}/ind-cement-tab0.jpg`,
        ctaLabel: "Explore HSM-WZ Split",
        ctaHref: "/new/products/azipod",
      },
      {
        id: "silo-level",
        label: "Silo Level & Pressure",
        title: "Acoustic ultrasonic and non-contact level sensing in dusty bins",
        body: "Dust-immune ultrasonic proximity sensors and pressure switches keep clinker conveyors and dust collectors running smoothly.",
        imageSrc:
          `${R2_TIER2}/ind-cement-tab1.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
    ],
  },

  battery: {
    slug: "battery",
    name: "Battery Manufacturing",
    heroSubtitle:
      "Precision laser displacement, slurry flow/level sensing and wireless utility monitoring for lithium gigafactories",
    heroImage:
      `${R2_TIER2}/ind-battery-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-battery.mp4`,
    introHeading: "STABLE UTILITY UPTIME & MICRON-LEVEL SENSING FOR BATTERY LINES",
    introBody:
      "Battery gigafactories depend on ultra-stable dry-room dehumidifiers, NMP solvent recovery pumps, vacuum pumps, and precision electrode coating webs. HSM Sensors protects dry-room rotating utilities with Ex ia wireless vibration monitoring while supplying laser/ultrasonic web sensors and corrosion-resistant flow/level instruments.",
    stats: [
      { value: "Ex ia IIC", label: "Intrinsically safe wireless monitoring for NMP solvent & electrolyte pump areas" },
      { value: "655 nm", label: "HSM41 laser displacement precision for electrode roll alignment and stacking" },
      { value: "24/7", label: "Continuous dry-room blower and vacuum-pump health visibility" },
    ],
    solutionTabs: [
      {
        id: "dryroom-phm",
        label: "Dry-Room & Vacuum PHM",
        title: "Prevent unplanned stops on NMP pumps and dry-room blowers",
        body: "Monitor solvent recovery pumps, chillers, and vacuum pumps wirelessly with Ex ia certified HSM-WZ sensors.",
        imageSrc:
          `${R2_TIER2}/ind-battery-tab0.jpg`,
        ctaLabel: "Explore HSM-WZ Ultra",
        ctaHref: "/new/products/gofa",
      },
      {
        id: "web-sensing",
        label: "Web & Slurry Instrumentation",
        title: "Laser displacement, ultrasonic web loop and slurry level control",
        body: "Pair non-contact ultrasonic & laser sensors with stainless pressure and temperature instrumentation across mixing and coating.",
        imageSrc:
          `${R2_TIER2}/ind-battery-tab1.jpg`,
        ctaLabel: "Explore Displacement & Optics",
        ctaHref: "/new/areas/robotics",
      },
    ],
  },

  buildings: {
    slug: "buildings",
    name: "Buildings & HVAC",
    heroSubtitle:
      "Wireless chiller, AHU and fire-water monitoring plus differential pressure and wireless pipeline IoT",
    heroImage:
      `${R2_TIER2}/ind-buildings-hero.jpg`,
    introHeading: "SMARTER MECHANICAL ROOMS AND ZERO-BLIND-SPOT FACILITY UTILITIES",
    introBody:
      "Hospitals, airports, commercial towers, and industrial parks run hundreds of HVAC chillers, booster pumps, fire-water mains, and air handlers across distributed basements and rooftops. HSM Sensors equips facility teams with wireless vibration-temperature nodes, 4G/NB-IoT fire-main pressure sensors, and differential pressure controllers.",
    stats: [
      { value: "3 Years", label: "Battery-powered wireless sensors eliminate basement-to-roof conduit runs" },
      { value: "NB-IoT / LoRa", label: "Wireless pressure, level and vibration nodes for fire mains and HVAC rooms" },
      { value: "4–5 Relays", label: "PCD pressure controllers trip booster pumps locally without extra PLCs" },
    ],
    solutionTabs: [
      {
        id: "hvac-phm",
        label: "Chillers & AHU Fans",
        title: "Catch HVAC bearing wear before summer peak outages",
        body: "HSMWZ-LR01 and WiFi/BLE vibration-temperature sensors monitor chillers, cooling towers, and air handlers effortlessly.",
        imageSrc:
          `${R2_TIER2}/ind-buildings-tab0.jpg`,
        ctaLabel: "Explore HSMWZ-LR01",
        ctaHref: "/new/products/emax-3",
      },
      {
        id: "fire-water",
        label: "Fire Mains & Booster Pumps",
        title: "Unmanned wireless pressure, level and flow supervision",
        body: "Monitor reservoir levels, fire-water riser pressure, and chilled-water flow with battery-powered IIoT sensors and 316L flow switches.",
        imageSrc:
          `${R2_TIER2}/ind-buildings-tab1.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
    ],
  },

  marine: {
    slug: "marine",
    name: "Marine & Offshore",
    heroSubtitle:
      "IP68 corrosion-resistant engine-room vibration monitoring, tank level telemetry and shaft-bearing diagnostics",
    heroImage: `${R2_TIER2}/ind-marine-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-marine.mp4`,
    introHeading: "RELIABLE ENGINE-ROOM & AUXILIARY MONITORING AT SEA",
    introBody:
      "Salt spray, continuous hull vibration, and long voyages away from dry-dock make unplanned auxiliary pump, purifier, or thruster-motor failures costly. HSM Sensors delivers IP68 wired (RS485/PoE) and wireless triaxial vibration-temperature monitoring alongside 316L marine tank level gauges, pressure transmitters, and flow switches.",
    pillarsHeading: "BUILT FOR HARSH MARITIME ENGINE ROOMS",
    pillars: [
      {
        title: "Continuous auxiliary machinery visibility",
        body: "Monitor seawater cooling pumps, ballast pumps, fuel purifiers, and auxiliary generators continuously across voyages.",
      },
      {
        title: "Salt-mist resistant 316L & IP68 builds",
        body: "Sealed wireless/wired vibration housings and SUS 316L wetted flow/level probes resist marine corrosion.",
      },
      {
        title: "Shore-sync predictive dry-dock planning",
        body: "Sync HSM IEM-Cloud equipment health reports in port so fleets order exact bearings and spares before overhaul.",
      },
    ],
    stats: [
      { value: "IP68", label: "Waterproof sealed vibration sensors suited for bilge and deck exposure" },
      { value: "RS485 / LoRa", label: "Flexible wired or wireless telemetry across steel bulkheads" },
      { value: "SUS 316L", label: "Marine-grade stainless steel flow, level and temperature instrumentation" },
    ],
    solutionTabs: [
      {
        id: "engine-room",
        label: "Engine-Room PHM",
        title: "Wired RS485/PoE and wireless monitoring for pumps and thrusters",
        body: "Track bearing health and thermal rise across ballast, cooling, and hydraulic pump skids with HSM-WZ sensors.",
        imageSrc: `${R2_TIER2}/ind-marine-tab0.jpg`,
        ctaLabel: "Explore Wireless & Wired PHM",
        ctaHref: "/new/areas/electrification",
      },
      {
        id: "tank-flow",
        label: "Tank Level & Cooling Flow",
        title: "Magnetic level gauges, submersible probes and thermal flow switches",
        body: "Direct visual + 4–20 mA tank monitoring paired with no-moving-part engine cooling flow verification.",
        imageSrc: `${R2_TIER2}/ind-marine-tab1.jpg`,
        ctaLabel: "Explore Process Suite",
        ctaHref: "/new/products/digital-powertrain",
      },
    ],
  },

  ports: {
    slug: "ports",
    name: "Ports & Terminals",
    heroSubtitle:
      "Wireless gearbox, hoist-motor and slewing-bearing condition monitoring for quay cranes and bulk conveyors",
    heroImage:
      `${R2_TIER2}/ind-ports-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-ports.mp4`,
    introHeading: "KEEPING QUAY CRANES, STACKERS AND BULK CONVEYORS ONLINE 24/7",
    introBody:
      "Container terminals and bulk ports run high-elevation hoist gearboxes, trolley drives, and kilometer-long belt conveyors where manual climbing inspections are hazardous. HSM Sensors installs long-range LoRa and 4G CAT1 wireless vibration-temperature-tilt sensors directly on crane machinery houses and conveyor head pulleys.",
    stats: [
      { value: "±90° Tilt", label: "HSMWZ-LR01 monitors structural tilt alongside triaxial vibration and temperature" },
      { value: "2 km", label: "LoRa 470 MHz coverage across expansive container yards and bulk piers" },
      { value: "IP68", label: "Typhoon- and salt-spray-sealed wireless sensors and outdoor base stations" },
    ],
    solutionTabs: [
      {
        id: "crane-phm",
        label: "Crane Gearboxes & Hoists",
        title: "Zero-climbing wireless diagnostics for STS and yard cranes",
        body: "Monitor main hoist motors, drum bearings, and trolley reducers remotely inside HSM IEM-Cloud.",
        imageSrc:
          `${R2_TIER2}/ind-ports-tab0.jpg`,
        ctaLabel: "Explore HSMWZ-LR01",
        ctaHref: "/new/products/emax-3",
      },
      {
        id: "bulk-conveyors",
        label: "Bulk Handling Conveyors",
        title: "Continuous bearing protection across dusty ship-unloaders and belts",
        body: "Dust-certified Ex ia IIIC sensors and draw-wire/ultrasonic position sensors protect continuous bulk transfer.",
        imageSrc:
          `${R2_TIER2}/ind-ports-tab1.jpg`,
        ctaLabel: "Explore HSM-WZ Split",
        ctaHref: "/new/products/azipod",
      },
    ],
  },

  railway: {
    slug: "railway",
    name: "Railway",
    heroSubtitle:
      "Tunnel ventilation fan monitoring, depot compressor diagnostics and HV substation fiber-optic temperature sensing",
    heroImage: `${R2_TIER2}/ind-railway-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-railway.mp4`,
    introHeading: "PROTECTING RAIL TUNNEL VENTILATION, DEPOTS AND TRACTION SUBSTATIONS",
    introBody:
      "Metro systems and railway corridors rely on large tunnel ventilation jet fans, drainage sump pumps, maintenance-depot compressors, and high-voltage traction switchgear. HSM Sensors delivers cable-free wireless vibration-temperature monitoring, submersible sump level transmitters, and 100 kV dielectric fiber-optic substation temperature monitoring.",
    stats: [
      { value: "100 kV", label: "Fluorescent fiber-optic hotspot monitoring for traction switchgear cabinets" },
      { value: "IP68", label: "Submersible drainage level and wireless vibration hardware for wet tunnels" },
      { value: "24/7", label: "Automated tunnel fan and depot equipment health tracking" },
    ],
    solutionTabs: [
      {
        id: "tunnel-fans",
        label: "Tunnel Fans & Sumps",
        title: "Monitor hard-to-reach tunnel jet fans and drainage pumps remotely",
        body: "HSM-WZ Ultra and HSMWZ-LR01 detect fan imbalance and pump bearing wear without closing tracks for manual checks.",
        imageSrc: `${R2_TIER2}/ind-railway-tab0.jpg`,
        ctaLabel: "Explore HSM-WZ Ultra",
        ctaHref: "/new/products/gofa",
      },
      {
        id: "traction-temp",
        label: "Substation Fiber Temp",
        title: "Dielectric hotspot monitoring for rail traction power cabinets",
        body: "Measure busbar joints safely under high voltage and heavy electromagnetic fields with zero metallic sensor leads.",
        imageSrc: `${R2_TIER2}/ind-railway-tab1.jpg`,
        ctaLabel: "Explore Pressure & Temp",
        ctaHref: "/new/areas/power-conversion-control",
      },
    ],
  },

  printing: {
    slug: "printing",
    name: "Printing & Packaging",
    heroSubtitle:
      "High-speed roller bearing diagnostics, ultrasonic web-loop control and precision incremental encoders",
    heroImage: `${R2_TIER2}/ind-printing-hero.jpg`,
    introHeading: "KEEPING HIGH-SPEED WEB PRESSES AND PACKAGING LINES VIBRATION-FREE",
    introBody:
      "Print quality and packaging throughput depend on smooth roller bearings, accurate web tension, and synchronized drives. HSM Sensors supplies wireless vibration sensors for main drive motors and vacuum blowers alongside ultrasonic web-loop distance sensors, laser displacement heads, and 2048 PPR incremental encoders.",
    stats: [
      { value: "2048 PPR", label: "Hollow-shaft incremental encoders for crisp roller speed and registration feedback" },
      { value: "120–4000 mm", label: "UB ultrasonic sensing unaffected by glossy film, foil or transparent packaging" },
      { value: "24 kHz", label: "High-frequency vibration capture identifying roller bearing wear before print chatter" },
    ],
    solutionTabs: [
      {
        id: "web-optics",
        label: "Web Ultrasonic & Encoders",
        title: "Accurate roll diameter, loop control and shaft speed feedback",
        body: "Acoustic UB ultrasonic barrels measure glossy film and clear substrates cleanly while HSM encoders lock axis speed.",
        imageSrc: `${R2_TIER2}/ind-printing-tab0.jpg`,
        ctaLabel: "Explore Displacement & Optics",
        ctaHref: "/new/areas/robotics",
      },
      {
        id: "press-phm",
        label: "Drive & Blower PHM",
        title: "Catch motor and vacuum-pump bearing degradation early",
        body: "HSM-WZ sensors detect bearing micro-defects before vibration degrades multi-color registration.",
        imageSrc: `${R2_TIER2}/ind-printing-tab1.jpg`,
        ctaLabel: "Explore HSM-WZ Ultra",
        ctaHref: "/new/products/gofa",
      },
    ],
  },

  solar: {
    slug: "solar",
    name: "Solar & Renewables",
    heroSubtitle:
      "Wind-turbine gearbox & generator diagnostics, 100 kV inverter-substation fiber temp and remote IIoT telemetry",
    heroImage:
      `${R2_TIER2}/ind-solar-hero.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-solar.mp4`,
    introHeading: "UNMANNED CONDITION MONITORING FOR DISTRIBUTED WIND, SOLAR & STORAGE",
    introBody:
      "Renewable generation assets sit across remote mountains, deserts, and rooftops where truck rolls are expensive. HSM Sensors combines 4G CAT1 direct-to-cloud wireless vibration-temperature sensors for wind gearboxes and BESS cooling pumps with 100 kV fiber-optic hotspot sensing inside step-up substations and inverter cabinets.",
    stats: [
      { value: "4G CAT1", label: "Direct-to-cloud telemetry across unmanned solar parks and wind nacelles" },
      { value: "100 kV", label: "Fluorescent fiber-optic busbar & transformer hotspot monitoring" },
      { value: "3 Years", label: "Low-maintenance battery autonomy for remote asset condition monitoring" },
    ],
    solutionTabs: [
      {
        id: "wind-bess",
        label: "Wind & BESS Cooling PHM",
        title: "Remote diagnostics for wind drives and battery liquid-cooling loops",
        body: "Monitor BESS thermal-management pumps and wind auxiliary drives via HSM-WZ Ultra 4G CAT1 and 316L flow switches.",
        imageSrc:
          `${R2_TIER2}/ind-solar-tab0.jpg`,
        ctaLabel: "Explore HSM-WZ Ultra",
        ctaHref: "/new/products/gofa",
      },
      {
        id: "substation-fiber",
        label: "Substation HV Temp",
        title: "Dielectric fiber-optic sensing for solar inverters and transformers",
        body: "Detect loose busbar terminations and thermal overload in unmanned collector substations continuously.",
        imageSrc:
          `${R2_TIER2}/ind-solar-tab1.jpg`,
        ctaLabel: "Explore Pressure & Temp",
        ctaHref: "/new/areas/power-conversion-control",
      },
    ],
  },
};

export function getIndustryDetail(slug: string): IndustryDetailData {
  return detailedIndustriesMap[slug] ?? detailedIndustriesMap.chemical;
}

/* ==========================================================================
   2. Business Areas (ALL 6 Core HSM Capability Pillars)
      Preserves existing route slugs for seamless CMS & PIM compatibility
   ========================================================================== */
export interface BusinessAreaData {
  readonly slug: string;
  readonly name: string;
  readonly heroSubtitle: string;
  readonly heroImage: string;
  readonly heroVideo?: string;
  readonly challengeHeading: string;
  readonly challengeBody: string;
  readonly videoPoster: string;
  readonly spotlightVideo?: string;
  readonly subNavLinks: readonly { readonly label: string; readonly href: string }[];
  readonly pillarsHeading?: string;
  readonly pillars?: readonly {
    readonly title: string;
    readonly body: string;
    readonly imageSrc?: string;
    readonly href?: string;
  }[];
  readonly offeringsHeading?: string;
  readonly offerings: readonly {
    readonly title: string;
    readonly subtitle: string;
    readonly href: string;
    readonly imageSrc: string;
  }[];
  readonly areaNews?: {
    readonly heading: string;
    readonly items: readonly {
      readonly id: string;
      readonly category: string;
      readonly title: string;
      readonly dateIso: string;
      readonly href: string;
      readonly imageSrc: string;
      readonly imageAlt: string;
    }[];
  };
}

export const businessAreasMap: Record<string, BusinessAreaData> = {
  electrification: {
    slug: "electrification",
    name: "Wireless Vibration & PHM",
    heroSubtitle:
      "Cable-free triaxial vibration, temperature, acoustic and 3D flux sensing — 180,000+ deployed nodes safeguarding 80,000+ industrial machines",
    heroImage: `${R2_TIER1}/home-area-phm.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-prod-wz-ultra.mp4?v=2`,
    challengeHeading: "ELIMINATE BLIND SPOTS ACROSS PUMPS, MOTORS, FANS AND SCREENS",
    challengeBody:
      "Manual weekly rounds miss rapid bearing degradation, while wired vibration systems cost too much in hazardous zones and tight outage windows. HSM Sensors offers a complete hardware family — 4G CAT1 direct-to-cloud, LoRa/LoRaWAN 2 km private network, split high-vibration probes, BLE/WiFi/NB-IoT, and wired RS485/PoE — all feeding unified HSM IEM-Cloud AI diagnostics.",
    videoPoster: `${R2_TIER1}/home-tech-wz-ultra.jpg`,
    subNavLinks: [
      { label: "HSM-WZ Ultra", href: "/new/products/gofa" },
      { label: "HSMWZ-LR01", href: "/new/products/emax-3" },
      { label: "HSM-WZ Split", href: "/new/products/azipod" },
      { label: "Service Network", href: "/new/where-to-buy" },
    ],
    pillarsHeading: "ENGINEERED FOR REAL INDUSTRIAL FLOORS",
    pillars: [
      {
        title: "Dual Gas & Dust Intrinsic Safety",
        body: "CQC certified Ex ia IIC T4 Ga & Ex ia IIIC T200 130°C Da (CQCIT26.0267X) plus IP68 waterproof enclosures.",
      },
      {
        title: "262,144-Point Live Waveform Streaming",
        body: "Streams long waveforms while acquiring — up to 24 kHz Z-axis / 12.8 kHz XY bandwidth for immediate bearing diagnosis.",
      },
      {
        title: "Up to 3-Year Battery Autonomy",
        body: "Ultra-low-power 35 µA sleep architecture with 19,000 mAh lithium-thionyl battery and stud/magnetic/adhesive mounting.",
      },
    ],
    offeringsHeading: "WIRELESS & WIRED PHM HARDWARE PORTFOLIO",
    offerings: [
      {
        title: "HSM-WZ Ultra (4G CAT1)",
        subtitle: "24 kHz wideband, 262K live streaming, acoustic & 3D magnetic flux speed",
        href: "/new/products/gofa",
        imageSrc: `${R2_TIER1}/prod-wz-ultra-studio.jpg`,
      },
      {
        title: "HSMWZ-LR01 (LoRa 2km)",
        subtitle: "5-in-1 vibration/temp/tilt with explosion-proof & outdoor LoRa gateways",
        href: "/new/products/emax-3",
        imageSrc: `${R2_TIER1}/prod-lr01-studio.jpg`,
      },
      {
        title: "HSM-WZ Split (High-Vibration)",
        subtitle: "Armored remote single/3-probe design built for coal screens & hot casings",
        href: "/new/products/azipod",
        imageSrc: `${R2_TIER1}/prod-split-studio.jpg`,
      },
      {
        title: "Wired RS485 / PoE & Handhelds",
        subtitle: "Continuous wired sensors for main compressors plus Ex mobile patrol terminals",
        href: "/new/products/digital-powertrain",
        imageSrc: `${R2_TIER1}/prod-wz-ultra-field.jpg`,
      },
    ],
    areaNews: {
      heading: "WIRELESS PHM DEPLOYMENT HIGHLIGHTS",
      items: [
        {
          id: "phm-1",
          category: "CERTIFICATION",
          title: "HSM-WZ series secures CQC Ex ia IIC T4 Ga & IIIC T200 130°C Da certification",
          dateIso: "2026-06-29",
          href: "/new/news/news-1",
          imageSrc: `${R2_TIER1}/home-tech-wz-ultra.jpg`,
          imageAlt: "HSM-WZ explosion-proof wireless sensor",
        },
        {
          id: "phm-2",
          category: "COAL WASHING",
          title: "Split high-vibration sensors solve chronic vibrating-screen monitoring failures",
          dateIso: "2026-11-16",
          href: "/new/industries/mining",
          imageSrc: `${R2_TIER1}/prod-split-screen.jpg`,
          imageAlt: "HSM-WZ Split sensor mounted on coal vibrating screen",
        },
        {
          id: "phm-3",
          category: "CHEMICAL PILOTS",
          title: "8 / 15 / 30-point pump health pilot packages shorten plant rollout to days",
          dateIso: "2026-11-22",
          href: "/new/industries/chemical",
          imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
          imageAlt: "Chemical pump manifold with HSM wireless vibration monitoring",
        },
      ],
    },
  },

  automation: {
    slug: "automation",
    name: "HSM IEM-Cloud AI Platform",
    heroSubtitle:
      "Key equipment condition monitoring, APEF early warning, FFT/envelope/acoustic diagnostics and AI LLM fault analysis",
    heroImage: `${R2_TIER1}/home-tech-iemcloud.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-prod-iemcloud.mp4`,
    challengeHeading: "TURN RAW WAVEFORMS INTO CLEAR MAINTENANCE DECISIONS",
    challengeBody:
      "Collecting vibration numbers alone still leaves plants guessing what broke and how urgent it is. HSM IEM-Cloud combines four-tier plant/unit/point management, automated bearing fault-frequency overlays, APEF adaptive filtering, acoustic mel-spectrogram playback, and an AI LLM diagnostic copilot — turning raw sensor streams into 900,000+ clear equipment health reports.",
    videoPoster: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
    subNavLinks: [
      { label: "HSM IEM-Cloud", href: "/new/products/genix" },
      { label: "Industries", href: "/new/industries" },
      { label: "Case Stories", href: "/new/stories/workforce-for-energy-resilience" },
      { label: "Request Demo", href: "/new/contact" },
    ],
    pillarsHeading: "SIX CORE DIAGNOSTIC MODULES",
    pillars: [
      {
        title: "Global Fleet Cockpit & Health Score",
        body: "Multi-dimensional equipment health scores roll up plant, workshop, machine, and bearing points in real time.",
      },
      {
        title: "FFT, Envelope & Acoustic Mel-Spectrogram",
        body: "Interactive time waveforms, 3,200-line spectra, impact shock envelopes, bearing fault markers, and synchronized audio playback.",
      },
      {
        title: "AI LLM Diagnosis & DCS/SCADA Integration",
        body: "Automated AI fault reports, customizable alarm thresholds, mobile patrol APP sync, and open TCP/IP / Modbus / REST interfaces.",
      },
    ],
    offeringsHeading: "HSM IEM-CLOUD DEPLOYMENT ARCHITECTURES",
    offerings: [
      {
        title: "On-Premise Intranet Server",
        subtitle: "Air-gapped local deployment inside refinery, chemical or power-plant OT networks",
        href: "/new/products/genix",
        imageSrc: `${R2_TIER1}/prod-iemcloud-room.jpg`,
      },
      {
        title: "Managed Cloud & Remote Experts",
        subtitle: "Zero-IT multi-site cloud platform backed by HSM remote diagnostic engineers",
        href: "/new/products/genix",
        imageSrc: `${R2_TIER1}/prod-iemcloud-studio.jpg`,
      },
      {
        title: "Mobile Ex Patrol APP",
        subtitle: "Pair handheld vibration spot-checks on non-critical units with online alerts",
        href: "/new/products/genix",
        imageSrc: `${R2_TIER1}/home-area-iemcloud.jpg`,
      },
      {
        title: "DCS / MES / SCADA Open API",
        subtitle: "Push alarms, health scores and trend status directly into existing control systems",
        href: "/new/contact",
        imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
      },
    ],
  },

  motion: {
    slug: "motion",
    name: "Flow & Level Instrumentation",
    heroSubtitle:
      "Zero-moving-part 316L thermal flow switches, closed-loop flow controllers and full-principle liquid level measurement",
    heroImage: `${R2_TIER1}/home-area-flowlevel.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-prod-process.mp4`,
    challengeHeading: "NO PADDLES TO JAM. EVERY TANK PRINCIPLE COVERED.",
    challengeBody:
      "Process pipes carry scale, debris, foam, and corrosive chemicals that destroy mechanical switches. Our Xiamen-built SUS 316L thermal-dispersion flow switches (HSM10/20/30) and S400 controllers operate with zero moving parts, while our level portfolio spans float switches, red-and-white magnetic gauges, magnetostrictive transmitters, submersible hydrostatic probes, capacitive sensors, and through-wall microwave switches.",
    videoPoster: `${R2_TIER1}/prod-process-studio.jpg`,
    subNavLinks: [
      { label: "Process Suite", href: "/new/products/digital-powertrain" },
      { label: "Flow Catalogue", href: "/products/flow" },
      { label: "Level Catalogue", href: "/products/level" },
      { label: "Contact", href: "/new/contact" },
    ],
    pillarsHeading: "FACTORY-DIRECT PROCESS PRECISION",
    pillars: [
      {
        title: "SUS 316L Solid-State Flow",
        body: "HSM10 single-point, HSM20 dual-alarm, and HSM30 digital LED thermal flow switches rated IP67 with relay, PNP/NPN, and 4–20 mA outputs.",
      },
      {
        title: "Full-Spectrum Tank Level",
        body: "Magnetic flip-column gauges, continuous 3–5 m magnetostrictive transmitters, deep-well submersible probes, and non-contact microwave switches.",
      },
      {
        title: "Custom Threads & Materials",
        body: "Built to order in Xiamen with custom insertion lengths, flanges, PTFE linings, and rapid evaluation sample dispatch.",
      },
    ],
    offeringsHeading: "FLOW & LEVEL PRODUCT FAMILIES",
    offerings: [
      {
        title: "HSM10 / 20 / 30 Thermal Flow Switches",
        subtitle: "Zero moving parts, SUS 316L wetted probe, IP67 sealed with digital LED display option",
        href: "/products/flow",
        imageSrc: `${R2_TIER1}/home-area-flowlevel.jpg`,
      },
      {
        title: "S400 Closed-Loop Flow Controller",
        subtitle: "Direct volumetric regulation paired with proportional control valves",
        href: "/products/flow",
        imageSrc: `${R2_TIER1}/home-tech-process.jpg`,
      },
      {
        title: "Magnetic & Magnetostrictive Level",
        subtitle: "Direct visual flip-column gauges plus continuous 4–20 mA / RS485 transmitters",
        href: "/products/level",
        imageSrc: `${R2_TIER1}/prod-process-studio.jpg`,
      },
      {
        title: "Submersible, Capacitive & Microwave",
        subtitle: "Deep wells, viscous slurries, and through-wall non-contact vessel level detection",
        href: "/products/level",
        imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
      },
    ],
  },

  "power-conversion-control": {
    slug: "power-conversion-control",
    name: "Pressure & Temperature",
    heroSubtitle:
      "Differential & gauge pressure controllers up to 40 MPa, Pt100 probes and 100 kV dielectric fluorescent fiber-optic temperature",
    heroImage: `${R2_TIER1}/home-area-pressuretemp.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-area-power.mp4`,
    challengeHeading: "FROM ±100 PA CLEANROOMS TO 100 KV HIGH-VOLTAGE SWITCHGEAR",
    challengeBody:
      "Whether regulating a compact pump skid with local relay trips or tracking hotspots inside energized medium-voltage switchgear where metal probes cannot enter, HSM Sensors builds accurate, factory-calibrated pressure and temperature instrumentation ready for custom industrial integration.",
    videoPoster: `${R2_TIER1}/prod-process-fiber.jpg`,
    subNavLinks: [
      { label: "Process Suite", href: "/new/products/digital-powertrain" },
      { label: "Pressure Catalogue", href: "/products/pressure" },
      { label: "Temp Catalogue", href: "/products/temperature" },
      { label: "Contact", href: "/new/contact" },
    ],
    pillarsHeading: "PRECISION MEASUREMENT & LOCAL CONTROL",
    pillars: [
      {
        title: "PDD Transmitters (40:1 Turndown)",
        body: "±100 Pa to 40 MPa differential and gauge pressure with 0.2 / 0.5 accuracy class and two-wire 4–20 mA output.",
      },
      {
        title: "PCD / PCC Smart Controllers",
        body: "Bright LED readout, keypad setpoints, and 4–5 relay outputs that drive pumps and alarms directly without a separate PLC.",
      },
      {
        title: "100 kV Fluorescent Fiber-Optic Temp",
        body: "Purely dielectric optical path measures live switchgear busbars and transformer windings safely under extreme EMI.",
      },
    ],
    offeringsHeading: "PRESSURE & TEMPERATURE PORTFOLIO",
    offerings: [
      {
        title: "PDD Differential Pressure",
        subtitle: "±100 Pa to 40 MPa, 0.2/0.5 class, stainless housing with G1/2 or M20×1.5 threads",
        href: "/products/pressure",
        imageSrc: `${R2_TIER1}/home-area-pressuretemp.jpg`,
      },
      {
        title: "PCD / PCC Pressure Controllers",
        subtitle: "Local LED display plus 4–5 configurable relay outputs for autonomous skid control",
        href: "/products/pressure",
        imageSrc: `${R2_TIER1}/prod-process-studio.jpg`,
      },
      {
        title: "TPS / TPT Pt100 & Pt1000 Probes",
        subtitle: "−200 to +600 °C custom-length stainless probes with 4–20 mA, RS485 or relay outputs",
        href: "/products/temperature",
        imageSrc: `${R2_TIER1}/home-tech-process.jpg`,
      },
      {
        title: "100 kV Fiber-Optic Temperature",
        subtitle: "Dielectric hotspot monitoring for high-voltage switchgear, transformers & substations",
        href: "/products/temperature",
        imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
      },
    ],
  },

  "renewable-power": {
    slug: "renewable-power",
    name: "Ex ia Safety & Laser Gas",
    heroSubtitle:
      "CQC Dual Gas & Dust Ex ia wireless condition monitoring paired with 0.06 s TDLAS laser methane leak detection",
    heroImage: `${R2_TIER1}/home-area-exgas.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-ind-oilgas.mp4`,
    challengeHeading: "PROACTIVE PROTECTION FOR HAZARDOUS GAS AND COMBUSTIBLE DUST ZONES",
    challengeBody:
      "Petrochemical tank farms, gas pipelines, coal washeries, and solvent rooms demand intrinsic safety and zero-delay leak warning. HSM Sensors unites CQC certified Ex ia IIC T4 Ga / Ex ia IIIC T200 130°C Da wireless condition monitoring with line-of-sight tunable diode laser absorption spectroscopy (TDLAS) methane detectors.",
    videoPoster: `${R2_TIER1}/camp-bento-petro.jpg`,
    subNavLinks: [
      { label: "HSM-WZ Ultra Ex", href: "/new/products/gofa" },
      { label: "Gas Catalogue", href: "/products/gas" },
      { label: "Ex Certification", href: "/new/news/news-1" },
      { label: "Contact", href: "/new/contact" },
    ],
    pillarsHeading: "CERTIFIED INTRINSIC SAFETY & REMOTE DETECTION",
    pillars: [
      {
        title: "CQCIT26.0267X Dual Ex ia",
        body: "Certified to GB/T 3836.1-2021 & GB/T 3836.4-2021 for both Zone 0 explosive gas (IIC T4 Ga) and Zone 20 dust (IIIC T200 130°C Da).",
      },
      {
        title: "0.06 s TDLAS Laser Methane",
        body: "Detects path-integrated methane leaks tens of meters away without operators walking into toxic or explosive plumes.",
      },
      {
        title: "Wearable, Handheld & Fixed Pan-Tilt",
        body: "Helmet-mounted patrol units, long-range handhelds, and explosion-proof scanning pan-tilt heads for unmanned tank farms.",
      },
    ],
    offeringsHeading: "SAFETY & GAS DETECTION SYSTEMS",
    offerings: [
      {
        title: "HSM-WZ221-Ex / 222-Ex Wireless",
        subtitle: "Intrinsically safe CAT1 triaxial vibration-temperature-acoustic monitoring",
        href: "/new/products/gofa",
        imageSrc: `${R2_TIER1}/prod-wz-ultra-studio.jpg`,
      },
      {
        title: "LoRa Explosion-Proof Base Station",
        subtitle: "HSM-GW-Ex flameproof wireless collector covering up to 200 Ex ia field nodes",
        href: "/new/products/emax-3",
        imageSrc: `${R2_TIER1}/prod-lr01-gateway.jpg`,
      },
      {
        title: "HSM1000 TDLAS Laser Methane",
        subtitle: "0.06 s remote methane leak localization via wearable, handheld & fixed pan-tilt heads",
        href: "/products/gas",
        imageSrc: `${R2_TIER1}/home-area-exgas.jpg`,
      },
      {
        title: "DOG200 & PHG-2091Pro Analytical",
        subtitle: "Process water, wastewater and fermentation dissolved oxygen & pH monitoring",
        href: "/products/analytical",
        imageSrc: `${R2_TIER1}/home-ind-biopharma.jpg`,
      },
    ],
  },

  robotics: {
    slug: "robotics",
    name: "Displacement, Optics & IIoT",
    heroSubtitle:
      "Linear displacement transducers, ultrasonic & laser TOF sensors, load cells and industrial wireless edge gateways",
    heroImage: `${R2_TIER1}/home-area-iot.jpg`,
    heroVideo: `${R2_VIDEOS}/vid-area-iot.mp4`,
    challengeHeading: "PRECISION MACHINE FEEDBACK MEETS UNMANNED EDGE CONNECTIVITY",
    challengeBody:
      "From hydraulic press strokes and AGV obstacle avoidance to remote pipeline monitoring with zero mains power, HSM Sensors engineers rugged electromechanical and optical sensors alongside multi-protocol 4G, LoRa, NB-IoT, WiFi, and ZigBee industrial edge gateways.",
    videoPoster: `${R2_TIER1}/prod-lr01-gateway.jpg`,
    subNavLinks: [
      { label: "Displacement", href: "/products/displacement" },
      { label: "Ultrasonic", href: "/products/ultrasonic" },
      { label: "Industrial IoT", href: "/products/iot" },
      { label: "Motion & Optics", href: "/products/motion" },
    ],
    pillarsHeading: "BUILT FOR AUTOMATED MACHINERY & REMOTE SITES",
    pillars: [
      {
        title: "0.002% FS Linear Position",
        body: "MPS rod (100M cycles), MDS draw-wire (up to 20 m), and non-contact MMS magnetostrictive linear transducers.",
        imageSrc: `${R2_TIER1}/home-area-iot.jpg`,
        href: "/products/displacement",
      },
      {
        title: "Acoustic & Laser Non-Contact",
        body: "UB ultrasonic barrels (120 mm–4 m, immune to color/gloss) and HSM41 laser displacement & 4 m infrared TOF sensors.",
        imageSrc: `${R2_TIER1}/home-tech-process.jpg`,
        href: "/products/ultrasonic",
      },
      {
        title: "Multi-Protocol Edge Gateways",
        body: "Explosion-proof, outdoor LoRa, 4G, 2.4G, ZigBee, and BLE gateways with TLS encryption and Modbus/SCADA bridging.",
        imageSrc: `${R2_TIER1}/prod-lr01-gateway.jpg`,
        href: "/products/iot",
      },
    ],
    offeringsHeading: "MACHINE SENSING & IIOT PORTFOLIO",
    offerings: [
      {
        title: "MPS / MDS / MMS Linear Displacement",
        subtitle: "Rod, 20 m draw-wire, and non-contact magnetostrictive position & velocity feedback",
        href: "/products/displacement",
        imageSrc: `${R2_TIER1}/home-area-iot.jpg`,
      },
      {
        title: "UB Ultrasonic Proximity Series",
        subtitle: "M12/M18/M30 non-contact detection for glass, liquids, conveyors and AGVs",
        href: "/products/ultrasonic",
        imageSrc: `${R2_TIER1}/prod-process-studio.jpg`,
      },
      {
        title: "HSM41 Laser & TOF Sensors",
        subtitle: "50–400 mm precision 655 nm spot and 2.5–4 m infrared TOF distance sensing",
        href: "/products/motion",
        imageSrc: `${R2_TIER1}/home-tech-process.jpg`,
      },
      {
        title: "Encoders, Load Cells & BDL50 Meters",
        subtitle: "2048 PPR encoders, 5 kN–5000 kg load cells and DIN-rail three-phase power meters",
        href: "/new/products",
        imageSrc: `${R2_TIER2}/ind-auto-tab1.jpg`,
      },
    ],
  },
};

export function getBusinessArea(slug: string): BusinessAreaData {
  return businessAreasMap[slug] ?? businessAreasMap.electrification;
}

/* ==========================================================================
   3. Flagship Product Detail (ALL 5 HSM Product Lines — 9-Tab Sticky Rail,
      50/50 Studio Split, Secondary Highlight, 66-SKU PIM Live Hydration!)
      Slugs preserved (`gofa`, `emax-3`, `genix`, `azipod`, `digital-powertrain`)
      so all CMS doc keys, PIM links & tests stay 100% seamless!
   ========================================================================== */
export interface ProductDownloadDoc {
  readonly id: string;
  readonly category: "Brochure" | "Certificate" | "Data sheet" | "Manual" | "Drawing";
  readonly popular?: boolean;
  readonly title: string;
  readonly summary: string;
  readonly language: string;
  readonly date: string;
  readonly size: string;
  readonly format: "PDF" | "ZIP";
  readonly thumbSrc?: string;
}

export interface ProductLineData {
  readonly slug: string;
  readonly areaName: string;
  readonly areaHref: string;
  readonly breadcrumbs: readonly { readonly label: string; readonly href?: string }[];
  readonly shortTitle: string;
  readonly heroTitle: string;
  readonly heroTagline: string;
  readonly videoSrc: string;
  readonly heroPoster: string;
  readonly overviewHeading: string;
  readonly overviewParagraphs: readonly string[];
  readonly overviewImage?: string;
  readonly overviewImageAlt?: string;
  readonly secondaryHighlight?: {
    readonly heading: string;
    readonly body: string;
    readonly imageSrc: string;
    readonly imageAlt: string;
  };
  readonly benefits: readonly { readonly title: string; readonly body: string }[];
  readonly gallery: readonly { readonly src: string; readonly alt: string; readonly caption: string }[];
  readonly specHeaders: readonly string[];
  readonly specRows: readonly { readonly label: string; readonly values: readonly string[] }[];
  readonly relatedContent: readonly { readonly title: string; readonly meta: string; readonly href: string; readonly imageSrc: string }[];
  readonly relatedOfferings: readonly { readonly title: string; readonly subtitle: string; readonly href: string; readonly imageSrc: string }[];
  readonly videoTitle: string;
  readonly videoDescription: string;
  readonly downloads: readonly ProductDownloadDoc[];
}

export const productLinesMap: Record<string, ProductLineData> = {
  gofa: {
    slug: "gofa",
    areaName: "Wireless Vibration & PHM",
    areaHref: "/new/areas/electrification",
    breadcrumbs: [
      { label: "Wireless Vibration & PHM", href: "/new/areas/electrification" },
      { label: "Wireless Sensors", href: "/new/products/gofa" },
      { label: "HSM-WZ Ultra (4G CAT1)" },
    ],
    shortTitle: "HSM-WZ Ultra",
    heroTitle: "HSM-WZ ULTRA SERIES",
    heroTagline:
      "4G CAT1 direct-to-cloud triaxial vibration, temperature, acoustic & 3D magnetic flux sensor — up to 24 kHz bandwidth and 262,144-point live streaming",
    videoSrc: `${R2_VIDEOS}/vid-prod-wz-ultra.mp4?v=2`,
    heroPoster: `${R2_TIER1}/home-tech-wz-ultra.jpg`,
    overviewHeading: "STREAM LONG WAVEFORMS LIVE. DIAGNOSE EARLY BEARING DEFECTS FASTER.",
    overviewParagraphs: [
      "The HSM-WZ Ultra family (HSM-WZ221 / HSM-WZ221-Ex standard 3.2 kHz and HSM-WZ222 / HSM-WZ222-Ex ultra-wideband 12.8–24 kHz) integrates triaxial vibration, surface temperature, acoustic voiceprint sensing, and 3D magnetic flux speed detection into a single IP68 wireless enclosure.",
      "Using 4G CAT1 direct cellular transmission with zero gateway infrastructure, sensors stream up to 262,144-point long waveforms live during acquisition — eliminating the slow flash-store-and-forward wait of legacy wireless nodes.",
      "Explosion-proof variants carry CQC dual gas & dust intrinsic safety certification (Ex ia IIC T4 Ga / Ex ia IIIC T200 130°C Da, Cert CQCIT26.0267X) and run up to 3 years on a 19,000 mAh lithium-thionyl battery — built for chemical pump farms, petrochemical units, power auxiliaries, and metallurgy drives.",
    ],
    overviewImage: `${R2_TIER1}/prod-wz-ultra-studio.jpg`,
    overviewImageAlt: "HSM-WZ222-Ex brushed titanium wireless vibration-temperature sensor studio view",
    secondaryHighlight: {
      heading: "24 KHZ ULTRA BANDWIDTH + 3D MAGNETIC FLUX SPEED WITHOUT TACHOMETER WIRES",
      body: "High-frequency Z-axis response up to 24 kHz (XY 12.8 kHz) captures microscopic early bearing spalling and gear-mesh harmonics with generous diagnostic margin, while built-in 3D magnetic flux detects VFD motor shaft RPM automatically — eliminating hazardous-zone speed-sensor cabling.",
      imageSrc: `${R2_TIER1}/prod-wz-ultra-highlight.jpg`,
      imageAlt: "HSM-WZ Ultra capturing 24 kHz high-frequency bearing vibration waveform",
    },
    benefits: [
      {
        title: "262,144-Point Live-Streamed Long Waveforms",
        body: "Streams directly as data is captured so reliability engineers inspect full high-resolution spectra within moments of an alarm trigger.",
      },
      {
        title: "Triaxial Vibration + Temp + Acoustic Voiceprint",
        body: "Combines RMS/peak/kurtosis vibration metrics, −40 to +125 °C surface temperature, and acoustic mel-spectrogram playback in one unit.",
      },
      {
        title: "CQC Dual Ex ia Gas & Dust Certified",
        body: "Ex ia IIC T4 Ga and Ex ia IIIC T200 130°C Da under GB/T 3836.1 & 3836.4-2021 with IP68 immersion-proof sealing.",
      },
      {
        title: "Direct 4G CAT1 — Zero Gateway Deployment",
        body: "Mount by stud, magnet, or industrial adhesive and power on; supports black-box alarm trigger, OTA firmware updates, and ~3-year battery life.",
      },
    ],
    gallery: [
      {
        src: `${R2_TIER1}/home-tech-wz-ultra.jpg`,
        alt: "HSM-WZ Ultra macro studio photograph",
        caption: "HSM-WZ222-Ex brushed-titanium wireless vibration-temperature-acoustic sensor",
      },
      {
        src: `${R2_TIER1}/prod-wz-ultra-highlight.jpg`,
        alt: "HSM-WZ Ultra 24 kHz ultra-wideband waveform capture",
        caption: "24 kHz Z-axis / 12.8 kHz XY bandwidth preserving early bearing impact signatures",
      },
      {
        src: `${R2_TIER1}/prod-wz-ultra-field.jpg`,
        alt: "HSM-WZ Ultra installed on industrial electric motor and fan bearings",
        caption: "Cable-free field installation on motor drive-end and non-drive-end bearing housings",
      },
      {
        src: `${R2_TIER1}/camp-bento-chemical.jpg`,
        alt: "HSM-WZ Ex ia deployment across chemical process pump manifold",
        caption: "8 / 15 / 30-point Ex ia pump-farm health monitoring pilot deployment",
      },
    ],
    specHeaders: ["Specification", "HSM-WZ221 (Std)", "HSM-WZ221-Ex (Ex)", "HSM-WZ222-Ex (Ultra Ex)"],
    specRows: [
      { label: "Wireless Transport", values: ["4G CAT1 (Direct)", "4G CAT1 (Direct)", "4G CAT1 (Direct)"] },
      { label: "Frequency Response", values: ["0.1 – 3,200 Hz", "0.1 – 3,200 Hz", "0.1 – 12.8 kHz (Z up to 24 kHz)"] },
      { label: "Max Waveform Points", values: ["262,144 pts (Live)", "262,144 pts (Live)", "262,144 pts (Live)"] },
      { label: "Sensing Channels", values: ["3-Axis Vib + Temp + Acoustic", "3-Axis Vib + Temp + Acoustic", "3-Axis + Temp + Acoustic + 3D Flux"] },
      { label: "Accel / Temp Range", values: ["±16 g (±5%) / −40~125 °C", "±16 g (±5%) / −40~125 °C", "±16 g (±5%) / −40~125 °C"] },
      { label: "Explosion-Proof", values: ["Industrial IP68", "Ex ia IIC T4 Ga / IIIC Da", "Ex ia IIC T4 Ga / IIIC Da"] },
      { label: "Battery & Autonomy", values: ["19,000 mAh (~3 yrs)", "10,000 mAh (~3 yrs)", "19,000 mAh (~3 yrs)"] },
      { label: "Mounting & Ambient", values: ["Stud / Magnet / Glue · −40~85 °C", "Stud / Magnet / Glue · −40~85 °C", "Stud / Magnet / Glue · −40~85 °C"] },
    ],
    relatedContent: [
      {
        title: "Eliminating unplanned pump stops in hazardous chemical zones without cable trenching",
        meta: "FIELD CASE STORY | CHEMICAL",
        href: "/new/stories/workforce-for-energy-resilience",
        imageSrc: `${R2_TIER1}/home-story-1.jpg`,
      },
      {
        title: "HSM-WZ series achieves CQC Dual Gas & Dust Ex ia certification (CQCIT26.0267X)",
        meta: "CERTIFICATION | 2026-06-29",
        href: "/new/news/news-1",
        imageSrc: `${R2_TIER1}/camp-bento-petro.jpg`,
      },
    ],
    relatedOfferings: [
      {
        title: "HSM IEM-Cloud AI Diagnostics",
        subtitle: "FFT spectra, bearing libraries, acoustic mel-maps and LLM automated reports",
        href: "/new/products/genix",
        imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
      },
      {
        title: "HSMWZ-LR01 LoRa 2 km Kit",
        subtitle: "Private LoRa / LoRaWAN wireless sensor + explosion-proof base station",
        href: "/new/products/emax-3",
        imageSrc: `${R2_TIER1}/prod-lr01-gateway.jpg`,
      },
    ],
    videoTitle: "Wireless Condition Monitoring & Predictive Maintenance Overview",
    videoDescription:
      "See how cable-free triaxial vibration-temperature telemetry and AI fault analysis safeguard rotating pumps, motors, fans, and compressors.",
    downloads: [
      {
        id: "wz-1",
        category: "Certificate",
        popular: true,
        title: "CQC Explosion-Proof Certificate & Annex – HSM-WZ Series (CQCIT26.0267X)",
        summary: "Official CQC Intime certificate confirming Ex ia IIC T4 Ga & Ex ia IIIC T200 130°C Da compliance under GB/T 3836.1 & 3836.4-2021 (valid through 2031-06-28).",
        language: "Chinese / English",
        date: "2026-06-29",
        size: "2.40 MB",
        format: "PDF",
        thumbSrc: `${R2_TIER1}/prod-wz-ultra-studio.jpg`,
      },
      {
        id: "wz-2",
        category: "Data sheet",
        popular: true,
        title: "HSM-WZ221 / HSM-WZ222-Ex 4G CAT1 Wireless Sensor Technical Datasheet",
        summary: "Complete electrical, frequency bandwidth, 262,144-point live streaming, acoustic voiceprint, battery life, and EN 61326-1 / EN 61010-1 EMC specifications.",
        language: "Chinese / English",
        date: "2026-09-18",
        size: "1.95 MB",
        format: "PDF",
      },
      {
        id: "wz-3",
        category: "Brochure",
        popular: true,
        title: "Chemical & Petrochemical 8 / 15 / 30-Point Pump Health Pilot Package Guide",
        summary: "Standardized point selection guide, installation checklist, commissioning timeline, and ROI framework for process pump farms.",
        language: "Chinese / English",
        date: "2026-11-22",
        size: "4.80 MB",
        format: "PDF",
      },
      {
        id: "wz-4",
        category: "Manual",
        title: "Rotating Equipment Wireless PHM Solution Manual (4G CAT1 Edition)",
        summary: "System topology, mounting torque guidelines, alarm threshold configuration, and Modbus/TCP third-party integration guide.",
        language: "Chinese",
        date: "2026-10-08",
        size: "6.15 MB",
        format: "PDF",
      },
    ],
  },

  "emax-3": {
    slug: "emax-3",
    areaName: "Wireless Vibration & PHM",
    areaHref: "/new/areas/electrification",
    breadcrumbs: [
      { label: "Wireless Vibration & PHM", href: "/new/areas/electrification" },
      { label: "LoRa Wireless Systems", href: "/new/products/emax-3" },
      { label: "HSMWZ-LR01 & Gateways" },
    ],
    shortTitle: "HSMWZ-LR01",
    heroTitle: "HSMWZ-LR01 LORA KIT",
    heroTagline:
      "5-in-1 LoRa 470 MHz / LoRaWAN wireless vibration-temperature-tilt sensor with 2 km range, 200 nodes per gateway and explosion-proof base stations",
    videoSrc: `${R2_VIDEOS}/vid-prod-lr01.mp4`,
    heroPoster: `${R2_TIER1}/home-tech-lr01.jpg`,
    overviewHeading: "FIVE PARAMETERS IN ONE COMPACT NODE. PRIVATE PLANT-WIDE LORA COVERAGE.",
    overviewParagraphs: [
      "Engineered for industrial sites with restricted cellular signal, air-gapped intranets, or dense pump-farm fleets, the HSMWZ-LR01 measures triaxial acceleration (0.01–157 m/s²), velocity (0.01–200 mm/s RMS), displacement (0.01–20 mm peak-to-peak), surface temperature (−40 to +125 °C), and structural tilt (−90° to +90°) simultaneously inside a compact φ63.7 × 71 mm IP68 housing.",
      "Paired with HSM LoRa Explosion-Proof Base Stations (HSM-GW-Ex) and Weatherproof Outdoor Gateways (HSM-GW-OD), each gateway synchronizes up to 200 field sensors across 500–700 m typical outdoor distances and up to 2 km line-of-sight — with edge alarm triggers, self-forming networks, and zero monthly SIM fees.",
    ],
    overviewImage: `${R2_TIER1}/prod-lr01-studio.jpg`,
    overviewImageAlt: "HSMWZ-LR01 matte-black LoRa wireless vibration-temperature sensor studio view",
    secondaryHighlight: {
      heading: "MATCHED EXPLOSION-PROOF & OUTDOOR LORA BASE STATIONS (UP TO 200 NODES)",
      body: "Deploy private on-premise LoRa 470–510 MHz networks inside chemical tank farms, underground/washery coal pump rooms, or power-plant cooling towers. Gateways bridge sensor traffic seamlessly over Ethernet, 4G, or LAN directly into local HSM IEM-Cloud servers and plant SCADA.",
      imageSrc: `${R2_TIER1}/prod-lr01-gateway.jpg`,
      imageAlt: "HSMWZ-LR01 paired with HSM explosion-proof and outdoor LoRa wireless base stations",
    },
    benefits: [
      { title: "5-in-1 Simultaneous Sensing", body: "Triaxial acceleration, velocity, displacement, surface temperature (−40~125 °C), and ±90° tilt in one φ63.7 × 71 mm node." },
      { title: "Up to 2 km LoRa & 200 Nodes/Gateway", body: "6-level adaptive data rate (0.3–5.5 kbps) with collision avoidance delivers rock-solid private telemetry without SIM card costs." },
      { title: "IP68 & Ex ia IIC T4 Ga Ready", body: "3.6 V lithium-thionyl battery delivers ≥2–3 years autonomy across −40 to +85 °C hazardous industrial environments." },
      { title: "Edge Alarm & Self-Organizing Mesh", body: "Instant edge threshold alarm push plus 1-second waveform capture up to 3,000 Hz for fast motor, pump, fan, and reducer triage." },
    ],
    gallery: [
      { src: `${R2_TIER1}/prod-lr01-studio.jpg`, alt: "HSMWZ-LR01 sensor close-up", caption: "HSMWZ-LR01 compact φ63.7 × 71 mm matte-black IP68 LoRa sensor" },
      { src: `${R2_TIER1}/prod-lr01-gateway.jpg`, alt: "HSMWZ-LR01 with LoRa gateways", caption: "Complete kit with LoRa explosion-proof (HSM-GW-Ex) and outdoor (HSM-GW-OD) gateways" },
      { src: `${R2_TIER1}/home-tech-lr01.jpg`, alt: "HSMWZ-LR01 mounted on centrifugal pump", caption: "Magnetic or stud installation on centrifugal pumps, motors, fans, and reducers" },
      { src: `${R2_TIER1}/camp-bento-power.jpg`, alt: "Power plant auxiliary pump coverage", caption: "Multi-point wireless blind-spot coverage across wet pump rooms and cooling towers" },
    ],
    specHeaders: ["Parameter", "HSMWZ-LR01 (LoRa 470)", "HSM-WZ224 (LoRaWAN Split)", "HSM-GW-Ex / OD Gateway"],
    specRows: [
      { label: "Measured Parameters", values: ["Accel + Vel + Disp + Temp + Tilt", "3-Axis Vib + Temp + Acoustic", "Up to 200 synced nodes"] },
      { label: "Acceleration / Velocity", values: ["0.01–157 m/s² (±16 g) / 0.01–200 mm/s", "±16 g (0.5 mg res) / 70 mm/s", "Edge aggregation & buffering"] },
      { label: "Freq Response / Temp", values: ["≤3,000 Hz (1s wave) / −40~125 °C", "0.1–3,200 Hz / −40~125 °C", "−40~85 °C industrial grade"] },
      { label: "RF Band & Distance", values: ["LoRa 470–510 MHz · up to 2 km", "LoRaWAN · 500 m (SF12)", "LoRa + Ethernet / LAN / 4G"] },
      { label: "Protection & Ex Rating", values: ["IP68 · Ex ia IIC T4 Ga", "IP68 · Split High-Vib Probe", "Flameproof Ex d / Outdoor IP66"] },
      { label: "Power & Dimensions", values: ["3.6 V Li-SOCl2 (≥2 yrs) · φ63.7×71 mm", "3.6 V 19,000 mAh (~3 yrs)", "AC 220 V / DC 24 V"] },
    ],
    relatedContent: [
      {
        title: "HSMWZ-LR01 LoRa 5-in-1 sensor and explosion-proof gateway kit launches for 2 km plant coverage",
        meta: "PRODUCT LAUNCH | 2026-11-06",
        href: "/new/news/news-5",
        imageSrc: `${R2_TIER1}/prod-lr01-gateway.jpg`,
      },
      {
        title: "Auxiliary pump-group blind-spot monitoring in power plants",
        meta: "INDUSTRY SOLUTION | POWER",
        href: "/new/industries/power-generation",
        imageSrc: `${R2_TIER1}/camp-bento-power.jpg`,
      },
    ],
    relatedOfferings: [
      { title: "HSM-WZ Ultra (4G CAT1)", subtitle: "Gateway-free 24 kHz wideband cellular sensor with 262K live streaming", href: "/new/products/gofa", imageSrc: `${R2_TIER1}/prod-wz-ultra-studio.jpg` },
      { title: "HSM IEM-Cloud AI Platform", subtitle: "Local intranet or cloud diagnostics with AI LLM fault analysis", href: "/new/products/genix", imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg` },
    ],
    videoTitle: "Private LoRa Industrial Monitoring Architecture",
    videoDescription: "How 200-node LoRa wireless gateways eliminate plant cabling across pump farms, fans, belt conveyors, and tank zones.",
    downloads: [
      { id: "lr-1", category: "Data sheet", popular: true, title: "HSMWZ-LR01 LoRa Wireless Vibration-Temp Sensor Product Sheet", summary: "Full 5-in-1 specifications, φ63.7×71 mm dimensions, LoRa 470 MHz distance matrix, and Ex/Outdoor gateway pairing.", language: "Chinese / English", date: "2026-11-06", size: "1.85 MB", format: "PDF", thumbSrc: `${R2_TIER1}/prod-lr01-studio.jpg` },
      { id: "lr-2", category: "Certificate", popular: true, title: "CQC Explosion-Proof Certificate – HSM-WZ Series (CQCIT26.0267X)", summary: "Official CQC intrinsic safety approval covering DC 3.6 V battery-powered wireless models.", language: "Chinese", date: "2026-06-29", size: "2.40 MB", format: "PDF" },
      { id: "lr-3", category: "Manual", title: "Rotating Equipment Wireless Monitoring Solution Manual (LoRaWAN Edition)", summary: "Gateway placement rules, antenna spacing, SF12 coverage planning, and on-premise server setup.", language: "Chinese", date: "2026-10-15", size: "5.90 MB", format: "PDF" },
    ],
  },

  genix: {
    slug: "genix",
    areaName: "HSM IEM-Cloud AI Platform",
    areaHref: "/new/areas/automation",
    breadcrumbs: [
      { label: "HSM IEM-Cloud AI Platform", href: "/new/areas/automation" },
      { label: "Diagnostic Software", href: "/new/products/genix" },
      { label: "HSM IEM-Cloud Suite" },
    ],
    shortTitle: "HSM IEM-Cloud",
    heroTitle: "HSM IEM-CLOUD AI",
    heroTagline:
      "Key equipment condition monitoring, APEF adaptive early warning, multi-spectrum diagnostics and AI LLM fault analysis platform",
    videoSrc: `${R2_VIDEOS}/vid-prod-iemcloud.mp4`,
    heroPoster: `${R2_TIER1}/home-tech-iemcloud.jpg`,
    overviewHeading: "FROM RAW VIBRATION SIGNALS TO CLOSED-LOOP AI MAINTENANCE",
    overviewParagraphs: [
      "HSM IEM-Cloud unifies wired, wireless, and handheld inspection data across plants, workshops, machines, and bearing measuring points — powering 80,000+ monitored assets, 900,000+ health reports, and 10,000+ verified closed-loop fault cases.",
      "Combining interactive time waveforms, FFT spectra, impact shock envelopes, acoustic mel-spectrogram audio playback, APEF adaptive filtering, an extensive rolling-bearing library, and an integrated AI LLM diagnostic assistant, HSM IEM-Cloud empowers every shift engineer to diagnose faults with specialist accuracy.",
    ],
    overviewImage: `${R2_TIER1}/prod-iemcloud-studio.jpg`,
    overviewImageAlt: "HSM IEM-Cloud AI neural spectrum diagnostic engine visual",
    secondaryHighlight: {
      heading: "AI LLM DIAGNOSTIC COPILOT + EXPERT BEARING FAULT LIBRARY",
      body: "Click any anomalous trend or FFT spectrum inside HSM IEM-Cloud to trigger automated AI health scoring, bearing BPFO/BPFI/BSF/FTF harmonic identification, plain-language maintenance recommendations, and auditable diagnostic history logs.",
      imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
      imageAlt: "HSM IEM-Cloud dark-mode dashboard showing health scores, FFT spectra and AI assistant",
    },
    benefits: [
      { title: "Four-Tier Plant-to-Bearing Architecture", body: "Manage multiple factories, divisions, rotating units, and triaxial points with customizable role-based permissions." },
      { title: "Full Professional Vibration & Acoustic Toolset", body: "Trend charts, time waveforms, FFT spectra, impact shock envelopes, acoustic mel-spectrograms, and audio playback." },
      { title: "APEF Adaptive Early Warning + AI Copilot", body: "Suppresses load-change false alarms while flagging subtle early bearing wear with automated LLM diagnosis reports." },
      { title: "On-Premise Intranet or Cloud + Open APIs", body: "Deploy behind your plant firewall or on cloud servers with native TCP/IP, Modbus, OPC UA, and DCS/MES/SCADA hooks." },
    ],
    gallery: [
      { src: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`, alt: "HSM IEM-Cloud dashboard interface", caption: "Multi-dimensional health score ring, FFT spectrum and AI LLM fault diagnosis" },
      { src: `${R2_TIER1}/home-tech-iemcloud.jpg`, alt: "HSM IEM-Cloud plant telemetry overview", caption: "Real-time plant-wide rotating machinery condition visualization" },
      { src: `${R2_TIER1}/prod-iemcloud-room.jpg`, alt: "Plant reliability control room", caption: "Shift-to-management visual cockpits and remote expert collaboration" },
      { src: `${R2_TIER1}/home-area-iemcloud.jpg`, alt: "Mobile patrol inspection sync", caption: "Field engineer verifying bearing diagnostics on rugged industrial tablet" },
    ],
    specHeaders: ["Capability", "HSM IEM-Cloud Local", "HSM IEM-Cloud SaaS", "Mobile Patrol APP"],
    specRows: [
      { label: "Deployment", values: ["On-premise intranet server", "Managed multi-site cloud", "Ex Android / iOS terminal"] },
      { label: "Diagnostic Views", values: ["Trend, FFT, Shock Envelope, Mel", "Trend, FFT, Shock Envelope, Mel", "Live alarms, trends & checklists"] },
      { label: "AI & Algorithms", values: ["APEF filter + Bearing Lib + AI", "APEF + AI LLM Copilot + Experts", "Instant alarm push & work orders"] },
      { label: "Plant Interfaces", values: ["DCS, MES, SCADA, Modbus, API", "HTTPS REST API / Webhook / SSO", "Offline sync + QR asset tagging"] },
    ],
    relatedContent: [
      { title: "HSM IEM-Cloud introduces AI LLM diagnosis copilot and acoustic mel-spectrogram analysis", meta: "PLATFORM UPGRADE | 2026-10-12", href: "/new/news/news-3", imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg` },
      { title: "From CQC dual Ex ia certification to closed-loop AI maintenance across 80,000+ assets", meta: "ENGINEERING BRIEF", href: "/new/stories/energy-resilience-and-decarbonization", imageSrc: `${R2_TIER1}/home-story-3.jpg` },
    ],
    relatedOfferings: [
      { title: "HSM-WZ Ultra (4G CAT1)", subtitle: "262,144-point live streaming wireless vibration-temperature sensor", href: "/new/products/gofa", imageSrc: `${R2_TIER1}/prod-wz-ultra-studio.jpg` },
      { title: "HSM-WZ Split (High-Vib)", subtitle: "Armored remote probe for coal vibrating screens and hot casings", href: "/new/products/azipod", imageSrc: `${R2_TIER1}/prod-split-studio.jpg` },
    ],
    videoTitle: "Inside HSM IEM-Cloud Predictive Maintenance",
    videoDescription: "Watch how unified plant dashboards, spectrum diagnostics, and AI automated reporting close the loop from early warning to planned repair.",
    downloads: [
      { id: "iem-1", category: "Manual", popular: true, title: "HSM IEM-Cloud Intelligent Diagnostics Platform User Guide", summary: "Step-by-step guide covering fleet overview, trend/FFT/shock envelope views, AI diagnostic logs, bearing archives, and alarm thresholds.", language: "Chinese", date: "2026-10-12", size: "5.40 MB", format: "PDF", thumbSrc: `${R2_TIER1}/prod-iemcloud-studio.jpg` },
      { id: "iem-2", category: "Brochure", popular: true, title: "HSM Smart Sensors & PHM System Solutions Brochure (7-Page Overview)", summary: "Company capability, hardware lineup, HSM IEM-Cloud architecture, customer roster, and certification gallery.", language: "Chinese / English", date: "2026-07-15", size: "8.20 MB", format: "PDF" },
      { id: "iem-3", category: "Data sheet", title: "DCS / MES / SCADA Protocol & Local Intranet Server Sizing Spec", summary: "Hardware sizing table for 50 to 5,000+ points plus Modbus TCP / REST API integration specifications.", language: "Chinese / English", date: "2026-09-28", size: "1.65 MB", format: "PDF" },
    ],
  },

  azipod: {
    slug: "azipod",
    areaName: "Wireless Vibration & PHM",
    areaHref: "/new/areas/electrification",
    breadcrumbs: [
      { label: "Wireless Vibration & PHM", href: "/new/areas/electrification" },
      { label: "High-Vibration Split Series", href: "/new/products/azipod" },
      { label: "HSM-WZ Split" },
    ],
    shortTitle: "HSM-WZ Split",
    heroTitle: "HSM-WZ SPLIT SERIES",
    heroTagline:
      "Separated armored probe & IP68 wireless collector engineered for coal vibrating screens, crushers, hot casings and tight spaces",
    videoSrc: `${R2_VIDEOS}/vid-prod-split.mp4`,
    heroPoster: `${R2_TIER1}/home-tech-split.jpg`,
    overviewHeading: "BUILT WHERE INTEGRATED WIRELESS SENSORS CANNOT SURVIVE",
    overviewParagraphs: [
      "Vibrating coal screens, jaw crushers, hot boiler ID fans, and shrouded gearbox bearings generate relentless multi-g impact shocks and high casing heat that quickly damage standard all-in-one battery wireless units.",
      "The HSM-WZ Split family (HSM-WZ223 single-probe CAT1, HSM-WZ223-3P three-probe CAT1, and HSM-WZ224 LoRaWAN split) separates the compact machined stainless sensing head (43 × 35 mm) from the IP68 anodized wireless collector via an armored cable — letting the probe ride extreme vibration while the battery and antenna stay completely isolated on static steelwork.",
    ],
    overviewImage: `${R2_TIER1}/prod-split-studio.jpg`,
    overviewImageAlt: "HSM-WZ223 anodized aluminum split collector box with armored vibration probe and antenna",
    secondaryHighlight: {
      heading: "THE HARD DIFFERENTIATOR FOR COAL WASHING SCREENS & MULTI-BEARING SHROUDS",
      body: "Available in 1-to-1 (HSM-WZ223 / HSM-WZ224) and cost-saving 1-to-3 multi-probe (HSM-WZ223-3P) editions — letting one IP68 wireless collector monitor three closely spaced bearing pedestals inside tight guards or across vibrating screen exciters simultaneously.",
      imageSrc: `${R2_TIER1}/prod-split-screen.jpg`,
      imageAlt: "HSM-WZ Split probe mounted on heavy coal vibrating screen with collector on static stanchion",
    },
    benefits: [
      { title: "Survives Extreme Screen & Crusher Shocks", body: "Decoupling battery and RF module from high-g mechanical excitation eliminates cracked housings and loose cells." },
      { title: "Single-Probe & 1-to-3 Multi-Probe Options", body: "HSM-WZ223-3P connects three separate triaxial vibration-temperature probes to one CAT1 collector to cut per-point cost." },
      { title: "Fits Tight Guards & High-Temp Zones", body: "Compact 43 × 35 mm armored probe reaches inside motor cowlings, coupling guards, and hot bearing blocks effortlessly." },
      { title: "Both 4G CAT1 & LoRaWAN Available", body: "Choose direct cellular CAT1 or private plant LoRaWAN — fully unified inside HSM IEM-Cloud alongside standard pump sensors." },
    ],
    gallery: [
      { src: `${R2_TIER1}/prod-split-studio.jpg`, alt: "HSM-WZ Split studio hardware", caption: "Machined aluminum collector (SW/CH1/ANT), armored cable, stainless probe and magnetic whip antenna" },
      { src: `${R2_TIER1}/prod-split-screen.jpg`, alt: "Coal vibrating screen split installation", caption: "Armored probe bolted to vibrating screen exciter bearing with static collector mount" },
      { src: `${R2_TIER1}/home-tech-split.jpg`, alt: "Heavy industrial vibrating machinery monitoring", caption: "Continuous protection across heavy-duty screens, crushers and kiln blowers" },
      { src: `${R2_TIER1}/camp-bento-coal.jpg`, alt: "Coal washing plant pump and screen suite", caption: "Combined Coal Washing Line & Pump Room monitoring package" },
    ],
    specHeaders: ["Metric", "HSM-WZ223 (1-Probe CAT1)", "HSM-WZ223-3P (3-Probe CAT1)", "HSM-WZ224 (1-Probe LoRaWAN)"],
    specRows: [
      { label: "Probe Channels", values: ["1 Armored Remote Probe", "3 Armored Remote Probes", "1 Armored Remote Probe"] },
      { label: "Wireless Protocol", values: ["4G CAT1 (Direct)", "4G CAT1 (Direct)", "LoRaWAN (500 m SF12)"] },
      { label: "Freq Range / Points", values: ["0.1–3,200 Hz / 4,096 pts", "0.1–3,200 Hz / 4,096 pts", "0.1–3,200 Hz / 4,096 pts"] },
      { label: "Measurements", values: ["3-Axis Vib + Temp + Acoustic", "3-Axis Vib + Temp + Acoustic", "3-Axis Vib + Temp + Acoustic"] },
      { label: "Protection & Battery", values: ["IP68 · 19,000 mAh (~3 yrs)", "IP68 · 19,000 mAh (~3 yrs)", "IP68 · 19,000 mAh (~3 yrs)"] },
      { label: "Probe / Collector Size", values: ["43×35 mm / 136×79×59 mm", "3×(43×35 mm) / 136×79×59 mm", "43×35 mm / 136×79×59 mm"] },
    ],
    relatedContent: [
      { title: "Split high-vibration sensing for coal screens and auxiliary blind-spot coverage", meta: "FIELD CASE STORY | COAL & POWER", href: "/new/stories/learn-connect-grow-career-development", imageSrc: `${R2_TIER1}/home-story-2.jpg` },
      { title: "Coal washing & mining pump-room monitoring kit", meta: "INDUSTRY SOLUTION | COAL", href: "/new/industries/mining", imageSrc: `${R2_TIER1}/camp-bento-coal.jpg` },
    ],
    relatedOfferings: [
      { title: "HSMWZ-LR01 (LoRa Integrated)", subtitle: "Standard pump & motor LoRa nodes sharing the same washery gateway", href: "/new/products/emax-3", imageSrc: `${R2_TIER1}/prod-lr01-studio.jpg` },
      { title: "HSM IEM-Cloud AI Platform", subtitle: "Unified exciter-bearing and pump-room health cockpit", href: "/new/products/genix", imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg` },
    ],
    videoTitle: "High-Vibration Split Sensor Deployment in Harsh Plants",
    videoDescription: "How decoupled probe-and-collector engineering keeps continuous wireless monitoring reliable on severe vibrating screens.",
    downloads: [
      { id: "sp-1", category: "Data sheet", popular: true, title: "HSM-WZ223 / 223-3P / 224 Split High-Vibration Sensor Datasheet", summary: "Armored cable ratings, 43×35 mm probe dimensions, 1-to-3 wiring diagram, and IP68 mechanical shock specs.", language: "Chinese / English", date: "2026-11-16", size: "2.10 MB", format: "PDF", thumbSrc: `${R2_TIER1}/prod-split-studio.jpg` },
      { id: "sp-2", category: "Brochure", popular: true, title: "Coal Preparation Plant Pump Room & Vibrating Screen Monitoring Kit", summary: "Complete Coal Washery package including Pump Room Kit, Line Kit, and Vibrating Screen Split Edition.", language: "Chinese", date: "2026-11-10", size: "6.40 MB", format: "PDF" },
    ],
  },

  "digital-powertrain": {
    slug: "digital-powertrain",
    areaName: "Flow & Level Instrumentation",
    areaHref: "/new/areas/motion",
    breadcrumbs: [
      { label: "Process Instrumentation", href: "/new/areas/motion" },
      { label: "66-SKU Factory Catalogue", href: "/new/products/digital-powertrain" },
      { label: "HSM Process Suite" },
    ],
    shortTitle: "HSM Process Suite",
    heroTitle: "HSM PROCESS SUITE (66 SKUS)",
    heroTagline:
      "Factory-direct Xiamen industrial sensors across flow, level, pressure, temperature, HV fiber-optics, laser methane, displacement, and analytical measurement",
    videoSrc: `${R2_VIDEOS}/vid-prod-process.mp4`,
    heroPoster: `${R2_TIER1}/home-tech-process.jpg`,
    overviewHeading: "SIXTY-SIX PROVEN PROCESS INSTRUMENTS. ENGINEERED AND CALIBRATED IN XIAMEN.",
    overviewParagraphs: [
      "Beyond wireless predictive maintenance, HSM Sensors Technology (Xiamen) Co., Ltd. manufactures and calibrates a complete 66-SKU catalogue of industrial process and machine sensors — built to national and international standards with custom insertion lengths, process threads, wetted materials, and output ranges.",
      "Every model below syncs live with our HSM Product Catalogue PIM database, offering standard 4–20 mA, RS485 Modbus RTU, relay, PNP/NPN, and 4G/LoRa/NB-IoT telemetry alongside factory-direct pricing and evaluation sample units.",
    ],
    overviewImage: `${R2_TIER1}/prod-process-studio.jpg`,
    overviewImageAlt: "HSM 316L stainless steel industrial flow, level, pressure and temperature sensor family",
    secondaryHighlight: {
      heading: "100 KV FLUORESCENT FIBER-OPTIC TEMPERATURE & 0.06 S LASER METHANE",
      body: "Alongside everyday flow, level, and pressure measurement, HSM delivers specialist high-value instrumentation: purely dielectric fluorescent fiber-optic temperature monitoring rated to 100 kV for energized switchgear, and 0.06-second TDLAS laser methane leak detectors for hazardous gas lines.",
      imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
      imageAlt: "HSM fluorescent fiber-optic temperature sensing inside high-voltage switchgear bay",
    },
    benefits: [
      { title: "10 Complete Measurement Categories", body: "Flow, Level, Pressure, Temperature, Ultrasonic, Laser Gas, Linear Displacement, DO/pH Analytical, Industrial IoT, and Motion/Optics." },
      { title: "Factory-Direct Xiamen Calibration", body: "Every instrument is assembled, pressure/temperature tested, and verified in Xiamen with traceable metrology certificates." },
      { title: "Custom Lengths, Threads & Materials", body: "Order custom probe lengths, G1/2 / M20×1.5 / flange mounts, SUS 316L / PTFE wetted parts, and tailored measuring spans." },
      { title: "Rapid Evaluation Samples & Global Export", body: "Standard catalogue SKUs ship rapidly as evaluation samples with English documentation and CE-compliant designs." },
    ],
    gallery: [
      { src: `${R2_TIER1}/prod-process-studio.jpg`, alt: "HSM 316L process sensor lineup", caption: "Thermal flow switch, differential pressure transmitter, Pt100 probe and linear transducer" },
      { src: `${R2_TIER1}/home-tech-process.jpg`, alt: "HSM industrial sensor calibration bench", caption: "Precision 316L wetted instrumentation assembled and tested in Xiamen" },
      { src: `${R2_TIER1}/prod-process-fiber.jpg`, alt: "100 kV fluorescent fiber-optic temperature", caption: "Dielectric fiber-optic hotspot sensing rated to 100 kV in HV switchgear" },
      { src: `${R2_TIER1}/home-area-iot.jpg`, alt: "Linear displacement and IIoT gateways", caption: "MPS/MDS/MMS linear transducers, UB ultrasonics and industrial wireless gateways" },
    ],
    specHeaders: ["Category", "Flagship HSM Models", "Key Range / Performance", "Outputs"],
    specRows: [
      { label: "Flow Sensing", values: ["HSM10 / HSM20 / HSM30 / S400", "Zero moving parts · SUS 316L · IP67", "Relay, PNP/NPN, 4–20 mA"] },
      { label: "Level Measurement", values: ["HWS10 / Magnetic / Magnetostrictive", "Up to 5 m continuous · Microwave non-contact", "Dry contact, 4–20 mA, RS485"] },
      { label: "Pressure & Temp", values: ["PDD / PCD / TPS / TPT / HV Fiber", "±100 Pa–40 MPa · −200~600 °C · 100 kV Fiber", "4–20 mA, 4–5 Relays, RS485"] },
      { label: "Gas, Optics & Motion", values: ["HSM1000 TDLAS / UB / MPS / DOG200", "0.06 s Methane · 0.002% FS · 130 °C SIP DO", "4–20 mA, RS485, 4G/LoRa"] },
    ],
    relatedContent: [
      { title: "Browse all 66 interactive HSM sensor specifications in the full PIM catalogue", meta: "66-SKU CATALOGUE | LIVE", href: "/products", imageSrc: `${R2_TIER1}/home-tech-process.jpg` },
      { title: "100 kV dielectric fiber-optic temperature monitoring for substations & data centers", meta: "PRODUCT BRIEF", href: "/new/news/trade-5", imageSrc: `${R2_TIER1}/prod-process-fiber.jpg` },
    ],
    relatedOfferings: [
      { title: "Flow & Level Sensing Area", subtitle: "Thermal flow switches, flow controllers and full tank level range", href: "/new/areas/motion", imageSrc: `${R2_TIER1}/home-area-flowlevel.jpg` },
      { title: "Pressure & Temperature Area", subtitle: "Differential pressure controllers, Pt100 probes and HV fiber optics", href: "/new/areas/power-conversion-control", imageSrc: `${R2_TIER1}/home-area-pressuretemp.jpg` },
    ],
    videoTitle: "Factory-Direct Precision Process Instrumentation",
    videoDescription: "How HSM Sensors combines rugged 316L process instruments with connected wireless telemetry across industrial plants.",
    downloads: [
      { id: "ps-1", category: "Brochure", popular: true, title: "HSM Sensors 66-SKU Industrial Instrumentation Master Catalogue", summary: "Full specification matrix across Flow, Level, Pressure, Temperature, Ultrasonic, Laser Gas, Displacement, Analytical, and IIoT.", language: "English / Chinese", date: "2026-10-05", size: "9.40 MB", format: "PDF", thumbSrc: `${R2_TIER1}/prod-process-studio.jpg` },
      { id: "ps-2", category: "Certificate", popular: true, title: "ISO 9001, EU CE Conformity & Xiamen Metrology Calibration Summary", summary: "Quality management system, CE safety/EMC declarations, and accredited metrology calibration traceability.", language: "English / Chinese", date: "2026-08-20", size: "2.15 MB", format: "PDF" },
    ],
  },
};

export function getProductLine(slug: string): ProductLineData {
  return productLinesMap[slug] ?? productLinesMap.gofa;
}

/* ==========================================================================
   4. Field Case Stories (3 Canonical HSM Engineering Stories)
   ========================================================================== */
export interface StoryArticleData {
  readonly slug: string;
  readonly category: string;
  readonly title: string;
  readonly deck: string;
  readonly kind: string;
  readonly readTime: string;
  readonly dateIso: string;
  readonly heroImage: string;
  readonly heroAlt: string;
  readonly takeaways: readonly [string, string, string];
  readonly sections: readonly {
    readonly heading: string;
    readonly paragraphs: readonly string[];
    readonly imageSrc?: string;
    readonly imageAlt?: string;
  }[];
  readonly secondaryBanner: {
    readonly heading: string;
    readonly body: string;
    readonly ctaLabel: string;
    readonly ctaHref: string;
    readonly imageSrc?: string;
    readonly imageAlt?: string;
  };
  readonly hubBannerImage?: string;
}

export const storiesMap: Record<string, StoryArticleData> = {
  "workforce-for-energy-resilience": {
    slug: "workforce-for-energy-resilience",
    category: "CHEMICAL & PETROCHEMICAL",
    title: "Eliminating Unplanned Pump Stops in Hazardous Chemical Zones Without Cable Trenching",
    deck: "How 8 / 15 / 30-point Ex ia wireless vibration-temperature pilots with 262,144-point live streaming waveforms catch early bearing degradation weeks before forced shutdowns.",
    kind: "Field Case Story",
    readTime: "5min",
    dateIso: "2026-10-20",
    heroImage: `${R2_TIER1}/home-story-1.jpg`,
    heroAlt: "HSM engineers testing wireless vibration-temperature monitoring setup on motor bench",
    takeaways: [
      "Manual weekly rounds create huge blind spots between shifts — early bearing spalling and seal distress often escalate to seizure before the next inspection.",
      "CQC certified Ex ia IIC T4 Ga wireless sensors deploy directly on running chemical pumps inside narrow maintenance windows with zero hot-work cable trenching.",
      "262,144-point live waveform streaming and 24 kHz Z-axis bandwidth give reliability teams instant FFT spectra and AI fault reports to schedule safe switchovers.",
    ],
    sections: [
      {
        heading: "WHY HAZARDOUS CHEMICAL PUMP FARMS NEED WIRELESS CONDITION MONITORING",
        paragraphs: [
          "Across continuous chemical and petrochemical facilities, hundreds of process, reflux, and transfer pumps sit inside dense pipe racks classified as explosive gas or dust atmospheres. Running armored conduit for conventional wired vibration systems requires extensive hot-work permits, scaffolding, and cabinet expansion — pushing ROI out by years.",
          "HSM Sensors solves this with standardized 8 / 15 / 30-point Pump Health Pilot Packages using HSM-WZ222-Ex (4G CAT1) or HSMWZ-LR01 (LoRa 2 km) sensors. Mounted cleanly via stud, magnetic base, or industrial adhesive, sensors go online in hours while respecting clear engineering boundaries: predictive monitoring guides switchover and overhaul without altering plant safety interlocks.",
        ],
        imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
        imageAlt: "Chemical plant pump group instrumented with Ex ia wireless sensors",
      },
      {
        heading: "LIVE-STREAMED 262,144-POINT WAVEFORMS AND 3D MAGNETIC FLUX SPEED",
        paragraphs: [
          "Legacy battery vibration nodes store short waveforms to internal flash and trickle-upload them hours later, missing fast transient load swings. The HSM-WZ Ultra streams up to 262,144-point long waveforms live during acquisition at up to 24 kHz Z-axis / 12.8 kHz XY bandwidth.",
          "Meanwhile, built-in 3D magnetic flux sensing detects variable-frequency drive shaft speed automatically — enabling accurate bearing fault-frequency cursors and order analysis inside HSM IEM-Cloud without pulling separate tachometer wires into hazardous areas.",
        ],
        imageSrc: `${R2_TIER1}/prod-wz-ultra-highlight.jpg`,
        imageAlt: "HSM-WZ Ultra capturing 24 kHz high-frequency bearing vibration waveform",
      },
      {
        heading: "CLOSED-LOOP DIAGNOSTICS PROVEN ACROSS 10,000+ FAULT CASES",
        paragraphs: [
          "Every alarm inside HSM IEM-Cloud pairs multi-dimensional health scoring, FFT/envelope spectra, acoustic mel-spectrogram audio playback, and AI LLM root-cause summaries — turning condition data into traceable work orders for spare bearings, planned switchovers, and long-cycle unit reliability.",
        ],
        imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
        imageAlt: "HSM IEM-Cloud diagnostic cockpit displaying FFT spectrum and AI analysis",
      },
    ],
    secondaryBanner: {
      heading: "BOOK AN 8 / 15 / 30-POINT SITE SURVEY FOR YOUR PLANT",
      body: "Connect directly with HSM Sensors' Xiamen application engineers (Manager Wang +86 183 5022 6317 / Manager Wu +86 136 5500 0701) to scope priority pump points and receive CQC Ex ia documentation.",
      ctaLabel: "Request pilot survey",
      ctaHref: "/new/contact",
      imageSrc: `${R2_TIER1}/camp-xiamen-lab.jpg`,
      imageAlt: "HSM Sensors Xiamen R&D and sensor calibration cleanroom",
    },
    hubBannerImage: `${R2_TIER1}/camp-hero-poster.jpg`,
  },

  "learn-connect-grow-career-development": {
    slug: "learn-connect-grow-career-development",
    category: "COAL & POWER AUXILIARIES",
    title: "Split High-Vibration Sensing for Coal Screens and Auxiliary Blind-Spot Coverage in Power Plants",
    deck: "Why severe coal vibrating screens require decoupled armored probes while power-plant auxiliaries excel with modular 6–30 point wireless retrofits.",
    kind: "Field Case Story",
    readTime: "4min",
    dateIso: "2026-09-22",
    heroImage: `${R2_TIER1}/home-story-2.jpg`,
    heroAlt: "HSM reliability engineers reviewing coal and power diagnostic curves",
    takeaways: [
      "Coal vibrating screens subject sensors to relentless multi-g impact shocks — HSM-WZ Split isolates the wireless collector and battery on static steelwork.",
      "Power plant auxiliaries (circulating pumps, feedwater boosters, cooling-tower fans) gain continuous online monitoring without touching main turbine TSI racks.",
      "Standardized Coal Washery Kits and 6–12 / 15–30 point Power Retrofit Kits streamline budgeting, installation during minor outages, and shift-level alarm closure.",
    ],
    sections: [
      {
        heading: "SOLVING COAL WASHING'S TOUGHEST ASSET: THE VIBRATING SCREEN",
        paragraphs: [
          "Across major coal enterprises such as CHN Energy, Huainan Mining, and Jingyuan Coal Group, vibrating screens sit at the heart of washery throughput — yet ordinary all-in-one wireless sensors fail rapidly under high-g screen excitation.",
          "HSM-WZ Split (HSM-WZ223 / 223-3P CAT1 and HSM-WZ224 LoRaWAN) separates the rugged 43 × 35 mm armored stainless probe from the IP68 wireless collector, preserving 3-year battery life and reliable RF connectivity while catching exciter bearing defects before screen side-plates crack.",
        ],
        imageSrc: `${R2_TIER1}/prod-split-screen.jpg`,
        imageAlt: "HSM-WZ Split probe installed on heavy coal vibrating screen",
      },
      {
        heading: "CLOSING AUXILIARY BLIND SPOTS IN THERMAL & HYDRO POWER PLANTS",
        paragraphs: [
          "Power plants already protect main turbines with wired TSI, but circulating pumps, lube-oil pumps, induced-draft fans, and cooling-tower drives often rely on manual walkdowns in damp pump houses. Starting with a 6–12 point wireless pilot and scaling to 15–30 points gives shift operators live trend curves and automated exception alerts inside HSM IEM-Cloud.",
        ],
        imageSrc: `${R2_TIER1}/camp-bento-power.jpg`,
        imageAlt: "Power generation cooling tower and auxiliary pump monitoring",
      },
      {
        heading: "SHIFTING PATROL TEAMS FROM BLIND ROUNDS TO TARGETED VERIFICATION",
        paragraphs: [
          "Instead of walking hundreds of healthy pumps every shift, maintenance teams receive automated APEF early warnings with bearing-specific fault frequencies and clear priority scores — reducing missed faults while elevating workforce safety.",
        ],
        imageSrc: `${R2_TIER1}/prod-iemcloud-room.jpg`,
        imageAlt: "Plant reliability team monitoring fleet health from control room",
      },
    ],
    secondaryBanner: {
      heading: "EXPLORE COAL WASHERY & POWER AUXILIARY PACKAGES",
      body: "Get detailed measuring-point layouts, vibrating-screen mounting drawings, and turnkey pilot pricing directly from our Xiamen engineering team.",
      ctaLabel: "Explore Coal & Mining Solutions",
      ctaHref: "/new/industries/mining",
      imageSrc: `${R2_TIER1}/camp-bento-coal.jpg`,
      imageAlt: "Coal washing pump room and screening line monitoring",
    },
    hubBannerImage: `${R2_TIER1}/camp-hero-poster.jpg`,
  },

  "energy-resilience-and-decarbonization": {
    slug: "energy-resilience-and-decarbonization",
    category: "ARCHITECTURE & COMPLIANCE",
    title: "From CQC Dual Ex ia Certification to Closed-Loop AI Maintenance Across 80,000+ Assets",
    deck: "Inside HSM Sensors' full-stack architecture uniting intrinsic safety, 66 process instruments, and HSM IEM-Cloud AI diagnostics.",
    kind: "Engineering Brief",
    readTime: "6min",
    dateIso: "2026-08-18",
    heroImage: `${R2_TIER1}/home-story-3.jpg`,
    heroAlt: "Clean sustainable industrial facility monitored by HSM Sensors",
    takeaways: [
      "CQC Certificate CQCIT26.0267X verifies both Zone 0 gas (Ex ia IIC T4 Ga) and Zone 20 dust (Ex ia IIIC T200 130°C Da) intrinsic safety.",
      "Combining mechanical PHM (wireless vibration-temperature) with process telemetry (flow, level, pressure, HV fiber temp, laser methane) eliminates operational silos.",
      "Over 180,000 deployed sensors and 900,000+ issued health reports validate HSM Sensors across chemical, power, coal, auto, biopharma, and metallurgy leaders.",
    ],
    sections: [
      {
        heading: "INDEPENDENT R&D, PRECISION CALIBRATION AND VERIFIED COMPLIANCE",
        paragraphs: [
          "Headquartered at Unit 502, No. 586 Hengtian Road, Jimei District, Xiamen, HSM Sensors Technology (Xiamen) Co., Ltd. integrates PCB/firmware engineering, precision SMT assembly, metrology calibration, and AI diagnostic modeling under one roof.",
          "Every hardware platform is backed by third-party certifications — including CQC national explosion-proof approval (CQCIT26.0267X), EU CE conformity, ISO 9001 quality management, Xiamen Institute of Metrology calibration certificates, invention patents, and software copyrights.",
        ],
        imageSrc: `${R2_TIER1}/camp-xiamen-lab.jpg`,
        imageAlt: "HSM Xiamen precision electronics production and calibration lab",
      },
      {
        heading: "UNITING ROTATING-EQUIPMENT PHM WITH 66 PROCESS SENSORS",
        paragraphs: [
          "True plant reliability requires seeing both how a machine moves and what flows through it. By offering 4G/LoRa/wired vibration-temperature monitoring alongside 316L thermal flow switches, magnetic level transmitters, 40 MPa pressure controllers, 100 kV fiber-optic temperature systems, and TDLAS laser methane detectors, HSM gives engineering teams one accountable manufacturer.",
        ],
        imageSrc: `${R2_TIER1}/home-tech-process.jpg`,
        imageAlt: "HSM 316L process sensor engineering manifold",
      },
      {
        heading: "FOUR-LAYER ARCHITECTURE BUILT FOR SECURE ENTERPRISE SCALE",
        paragraphs: [
          "From edge sensing (wired, wireless, and handheld) through industrial gateways and firewalls into local intranet or cloud HSM IEM-Cloud servers, every layer supports open Modbus, TCP/IP, and REST interfaces into existing DCS, MES, and SCADA platforms.",
        ],
        imageSrc: `${R2_TIER1}/prod-iemcloud-studio.jpg`,
        imageAlt: "HSM IEM-Cloud AI neural diagnostics visualization",
      },
    ],
    secondaryBanner: {
      heading: "DISCOVER SOLUTIONS FOR YOUR INDUSTRY",
      body: "See how HSM Sensors safeguards rotating machinery and critical processes across 18 industrial sectors.",
      ctaLabel: "Explore all 18 industries",
      ctaHref: "/new/industries",
      imageSrc: `${R2_TIER1}/camp-bento-petro.jpg`,
      imageAlt: "Modern petrochemical facility under continuous wireless monitoring",
    },
    hubBannerImage: `${R2_TIER1}/camp-hero-poster.jpg`,
  },
};

export function getStoryArticle(slug: string): StoryArticleData {
  return storiesMap[slug] ?? storiesMap["workforce-for-energy-resilience"];
}

/* ==========================================================================
   5. Media Hub & Press Releases (18 Authentic HSM Announcements:
      6 Company / 6 Products & Pilots / 6 Certifications & Milestones)
   ========================================================================== */
export type PressTabId = "group" | "trade" | "adhoc";

export interface PressReleaseArticle {
  readonly slug: string;
  readonly tab: PressTabId;
  readonly categoryLabel: string;
  readonly title: string;
  readonly dateIso: string;
  readonly location: string;
  readonly imageSrc?: string;
  readonly imageAlt: string;
  readonly graphicLines?: readonly [string, string];
  readonly highlights: readonly string[];
  readonly paragraphs: readonly string[];
  readonly downloads: readonly { readonly label: string; readonly size: string }[];
}

export const pressReleases: readonly PressReleaseArticle[] = [
  /* ---- COMPANY / GROUP (6) ---- */
  {
    slug: "news-1",
    tab: "group",
    categoryLabel: "CERTIFICATION MILESTONE",
    title: "HSM-WZ Wireless Vibration-Temperature Series Achieves CQC Dual Gas & Dust Ex ia Certification",
    dateIso: "2026-06-29",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/home-tech-wz-ultra.jpg`,
    imageAlt: "HSM-WZ explosion-proof wireless vibration-temperature sensor",
    highlights: [
      "Certificate No. CQCIT26.0267X issued by CQC Intime Testing Technology Co., Ltd. (valid through June 28, 2031)",
      "Dual highest-grade intrinsic safety: Ex ia IIC T4 Ga (Zone 0 explosive gas) and Ex ia IIIC T200 130°C Da (Zone 20 combustible dust)",
      "Covers both DC 24 V wired (Ui 28 V, Ii 93 mA, Pi 0.65 W) and DC 3.6 V ER26500 lithium-battery wireless HSM-WZ models under Q/HSM 01-2026",
    ],
    paragraphs: [
      "HSM Sensors Technology (Xiamen) Co., Ltd. has officially obtained CQC Explosion-Proof Certificate CQCIT26.0267X for its HSM-WZ intelligent temperature-vibration sensor family, verifying full compliance with GB/T 3836.1-2021 and GB/T 3836.4-2021 intrinsic safety standards.",
      "With dual gas (Ex ia IIC T4 Ga) and dust (Ex ia IIIC T200 130°C Da) ratings alongside IP66/IP68 environmental sealing, chemical refineries, petrochemical tank farms, coal preparation plants, and grain/pharmaceutical dust zones can deploy wireless predictive maintenance safely without costly flameproof cable trenching.",
    ],
    downloads: [
      { label: "CQC Explosion-Proof Certificate CQCIT26.0267X (PDF)", size: "2.4 MB" },
      { label: "HSM-WZ Model Coding & Intrinsic Safety Parameters Annex (PDF)", size: "890 KB" },
    ],
  },
  {
    slug: "news-2",
    tab: "group",
    categoryLabel: "PRODUCT LAUNCH",
    title: "HSM-WZ Ultra 4G CAT1 Sensor Delivers 24 kHz Bandwidth and 262,144-Point Live Waveform Streaming",
    dateIso: "2026-09-18",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/prod-wz-ultra-highlight.jpg`,
    imageAlt: "HSM-WZ Ultra 24 kHz wideband vibration waveform",
    highlights: [
      "Streams up to 262,144-point long waveforms live during capture — eliminating slow flash buffering delays",
      "Z-axis up to 24 kHz / XY 12.8 kHz bandwidth preserves high-frequency early bearing impact signatures",
      "Integrates acoustic voiceprint monitoring and 3D magnetic flux speed detection with ~3-year battery life",
    ],
    paragraphs: [
      "HSM Sensors has launched the flagship HSM-WZ222-Ex Ultra wideband 4G CAT1 wireless vibration-temperature sensor, setting a new engineering benchmark for gateway-free rotating machinery diagnostics.",
      "By combining real-time 262,144-point live streaming with 3D magnetic flux RPM tracking and acoustic mel-spectrogram capture, plant engineers diagnose incipient bearing wear and gear defects on variable-speed motors without installing external tachometers or local gateways.",
    ],
    downloads: [
      { label: "HSM-WZ Ultra Technical Datasheet (PDF)", size: "1.95 MB" },
      { label: "262K Live Waveform Engineering Note (PDF)", size: "1.20 MB" },
    ],
  },
  {
    slug: "news-3",
    tab: "group",
    categoryLabel: "PLATFORM UPGRADE",
    title: "HSM IEM-Cloud Introduces AI LLM Fault Diagnosis Copilot and Acoustic Mel-Spectrogram Analysis",
    dateIso: "2026-10-12",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
    imageAlt: "HSM IEM-Cloud AI diagnostic dashboard",
    highlights: [
      "Embedded AI LLM assistant generates plain-language fault conclusions and maintenance action items directly from FFT & shock envelopes",
      "Adds acoustic mel-spectrogram visualization and synchronized audio playback alongside triaxial vibration trends",
      "Supports both air-gapped on-premise intranet servers and managed cloud deployments with open DCS/MES/SCADA APIs",
    ],
    paragraphs: [
      "The latest release of HSM IEM-Cloud brings generative AI fault diagnosis and acoustic voiceprint analysis directly to industrial maintenance teams, bridging the gap between raw vibration spectra and actionable overhaul decisions.",
      "Backed by HSM's rolling-bearing database, APEF adaptive early-warning filtering, and knowledge distilled from over 10,000 closed-loop field cases, the platform reduces diagnostic reliance on scarce senior vibration analysts.",
    ],
    downloads: [
      { label: "HSM IEM-Cloud Platform Overview & User Guide (PDF)", size: "5.4 MB" },
    ],
  },
  {
    slug: "news-4",
    tab: "group",
    categoryLabel: "SCALE MILESTONE",
    title: "180,000+ Sensors Deployed and 900,000+ Equipment Health Reports Issued Nationwide",
    dateIso: "2026-10-28",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/camp-hero-poster.jpg`,
    imageAlt: "180,000+ deployed HSM sensors milestone",
    graphicLines: ["180,000+", "SENSORS LIVE"],
    highlights: [
      "Over 80,000 industrial rotating assets actively monitored across 1,000+ enterprise plants",
      "10,000+ verified closed-loop fault cases preventing costly emergency shutdowns across six core sectors",
      "Trusted by Air Products, Air Liquide, CHN Energy, China Huaneng, China Datang, FAW Toyota, Yangtze River Pharma, and Jinchuan Group",
    ],
    paragraphs: [
      "HSM Sensors Technology (Xiamen) Co., Ltd. has surpassed 180,000 deployed industrial sensors and 900,000 issued equipment health examination reports across China's chemical, coal, power, automotive, biopharmaceutical, and metallurgy industries.",
      "This operational scale powers continuous refinement of HSM IEM-Cloud's APEF warning algorithms and AI bearing-fault models, delivering faster commissioning and higher diagnostic accuracy for every new plant deployment.",
    ],
    downloads: [
      { label: "HSM Sensors Corporate Capability Brochure (PDF)", size: "8.2 MB" },
    ],
  },
  {
    slug: "news-5",
    tab: "group",
    categoryLabel: "PRODUCT LAUNCH",
    title: "HSMWZ-LR01 LoRa 5-in-1 Wireless Sensor and Explosion-Proof Gateway Kit Launches for 2 km Plant Coverage",
    dateIso: "2026-11-06",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/prod-lr01-gateway.jpg`,
    imageAlt: "HSMWZ-LR01 LoRa sensor and base stations",
    highlights: [
      "Simultaneous triaxial acceleration, velocity, displacement, surface temperature (−40~125 °C), and ±90° tilt in φ63.7×71 mm IP68 package",
      "LoRa 470–510 MHz self-forming private network reaches up to 2 km with 200 synchronized sensors per base station",
      "Paired with HSM-GW-Ex explosion-proof and HSM-GW-OD weatherproof outdoor wireless base stations",
    ],
    paragraphs: [
      "Designed for industrial sites requiring private intranet wireless coverage without ongoing cellular SIM fees, the HSMWZ-LR01 kit combines five-parameter condition sensing with rugged explosion-proof and outdoor LoRa gateways.",
      "Ideal for process pump farms, cooling towers, fans, reducers, bearings, and belt conveyors, the kit deploys rapidly via magnetic, adhesive, or stud mounts and delivers ≥2 years of battery autonomy.",
    ],
    downloads: [
      { label: "HSMWZ-LR01 Datasheet & Gateway Pairing Sheet (PDF)", size: "1.85 MB" },
    ],
  },
  {
    slug: "news-6",
    tab: "group",
    categoryLabel: "INDUSTRY PILOT",
    title: "Standardized 8 / 15 / 30-Point Pump Health Pilot Packages Accelerate Predictive Maintenance Rollouts",
    dateIso: "2026-11-22",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
    imageAlt: "Chemical pump manifold under HSM wireless pilot monitoring",
    highlights: [
      "Modular 8, 15, and 30-point chemical/petrochemical kits plus 6–12 point power auxiliary kits simplify enterprise approval",
      "Includes on-site point survey, Ex ia installation guidance, HSM IEM-Cloud onboarding, and baseline diagnostic report",
    ],
    paragraphs: [
      "To help industrial plants prove predictive maintenance ROI rapidly without massive upfront capital projects, HSM Sensors has standardized turnkey pilot packages tailored for chemical pump farms, petrochemical units, coal washeries, and power plant auxiliaries.",
    ],
    downloads: [
      { label: "Turnkey Pilot Package Brochure (PDF)", size: "4.8 MB" },
    ],
  },

  /* ---- PRODUCTS & PILOTS / TRADE (6) ---- */
  {
    slug: "trade-1",
    tab: "trade",
    categoryLabel: "CHEMICAL PILOT",
    title: "8 / 15 / 30-point Ex ia pump-farm health pilot eliminates reactive chemical shutdowns",
    dateIso: "2026-11-22",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
    imageAlt: "Chemical pump farm wireless monitoring",
    highlights: [
      "Zero cable trenching inside hazardous chemical pump zones using Ex ia IIC T4 Ga sensors",
      "262,144-point live waveform capture supports planned switchover before catastrophic seal or bearing failure",
    ],
    paragraphs: [
      "Chemical manufacturers face high outage costs whenever a critical process pump fails unexpectedly. HSM's standardized 8 / 15 / 30-point wireless package equips priority pumps and drive motors with continuous triaxial vibration and temperature telemetry in a single minor maintenance window.",
    ],
    downloads: [{ label: "Chemical Pump Pilot Solution Brief (PDF)", size: "3.2 MB" }],
  },
  {
    slug: "trade-2",
    tab: "trade",
    categoryLabel: "COAL WASHING",
    title: "HSM-WZ Split high-vibration sensors bring continuous visibility to coal vibrating screens",
    dateIso: "2026-11-16",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/prod-split-screen.jpg`,
    imageAlt: "Coal vibrating screen split wireless monitoring",
    highlights: [
      "Armored remote probe isolates battery and wireless collector from extreme multi-g screen vibration",
      "Combines seamlessly with standard pump-room LoRaWAN kits inside one HSM IEM-Cloud washery cockpit",
    ],
    paragraphs: [
      "Vibrating screens are the hardest rotating machines to monitor wirelessly in coal preparation plants. HSM-WZ Split (single-probe and 1-to-3 probe editions) solves shock durability while providing continuous exciter bearing health alerts.",
    ],
    downloads: [{ label: "Coal Washery & Screen Kit Brief (PDF)", size: "6.4 MB" }],
  },
  {
    slug: "trade-3",
    tab: "trade",
    categoryLabel: "POWER AUXILIARIES",
    title: "6–30 point wireless retrofit covers circulation pump and fan blind spots without altering main TSI",
    dateIso: "2026-11-08",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/camp-bento-power.jpg`,
    imageAlt: "Power generation cooling tower and auxiliary pump monitoring",
    highlights: [
      "Clear engineering boundary: monitors auxiliary pumps, oil pumps, and fans without modifying main turbine TSI",
      "IP68 waterproof construction handles damp pump pits and outdoor cooling towers reliably",
    ],
    paragraphs: [
      "Power generation utilities are deploying HSM's 6–12 point pilot and 15–30 point expansion wireless packages during scheduled minor outages to close manual inspection blind spots across critical auxiliary machinery.",
    ],
    downloads: [{ label: "Power Auxiliary Blind-Spot Package (PDF)", size: "4.1 MB" }],
  },
  {
    slug: "trade-4",
    tab: "trade",
    categoryLabel: "PETROCHEMICAL",
    title: "Zero-trenching Ex ia IIC T4 Ga monitoring protects long-cycle refinery rotating equipment",
    dateIso: "2026-10-25",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/camp-bento-petro.jpg`,
    imageAlt: "Petrochemical refinery wireless sensor monitoring",
    highlights: [
      "Eliminates hot-work conduit permits across dense refinery pipe racks and tank farms",
      "Pairs seamlessly with HSM1000 0.06 s TDLAS laser methane leak detection",
    ],
    paragraphs: [
      "Petrochemical complexes running multi-year turnaround cycles rely on continuous pump and compressor bearing diagnostics plus remote laser gas detection to protect plant personnel and asset availability.",
    ],
    downloads: [{ label: "Petrochemical Pump Pilot Brief (PDF)", size: "3.8 MB" }],
  },
  {
    slug: "trade-5",
    tab: "trade",
    categoryLabel: "HV TEMPERATURE",
    title: "100 kV dielectric fluorescent fiber-optic sensing safeguards switchgear and data center transformers",
    dateIso: "2026-10-14",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
    imageAlt: "100 kV fluorescent fiber-optic temperature monitoring inside switchgear",
    highlights: [
      "Purely dielectric optical fiber withstands 100 kV with total immunity to high-voltage EMI",
      "Direct contact hotspot detection on live switchgear busbars, breaker contacts, and transformer windings",
    ],
    paragraphs: [
      "Where metallic Pt100 probes cannot safely contact energized conductors, HSM Sensors' fluorescent fiber-optic temperature system delivers continuous, drift-free thermal protection for power substations and AI data center electrical rooms.",
    ],
    downloads: [{ label: "HV Fiber-Optic Temperature Datasheet (PDF)", size: "1.4 MB" }],
  },
  {
    slug: "trade-6",
    tab: "trade",
    categoryLabel: "PROCESS INSTRUMENTATION",
    title: "66-SKU Xiamen process sensor catalogue syncs live with HSM online engineering showcase",
    dateIso: "2026-10-03",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/prod-process-studio.jpg`,
    imageAlt: "HSM 66-SKU stainless steel process instrumentation family",
    highlights: [
      "10 measurement categories including flow, level, pressure, temperature, ultrasonic, laser gas, displacement, and DO/pH",
      "Factory-direct evaluation samples and custom lengths, threads, and wetted materials built in Xiamen",
    ],
    paragraphs: [
      "Industrial engineers can now explore HSM's full 66-SKU process sensor catalogue directly alongside wireless predictive maintenance systems — simplifying single-vendor procurement across complete plant retrofits.",
    ],
    downloads: [{ label: "66-SKU Process Sensor Master Catalogue (PDF)", size: "9.4 MB" }],
  },

  /* ---- CERTIFICATIONS & MILESTONES / AD-HOC (6) ---- */
  {
    slug: "adhoc-1",
    tab: "adhoc",
    categoryLabel: "CERTIFICATION",
    title: "CQC Explosion-Proof Certificate CQCIT26.0267X Validated Through June 2031",
    dateIso: "2026-06-29",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/prod-wz-ultra-studio.jpg`,
    imageAlt: "CQC certified HSM-WZ sensor",
    graphicLines: ["Ex ia IIC T4 Ga", "CQCIT26.0267X"],
    highlights: [
      "Verified by CQC Intime Testing Technology Co., Ltd. to GB/T 3836.1-2021 & GB/T 3836.4-2021",
      "Publicly verifiable at https://www.cqc-it.com/ under manufacturer HSM Sensors Technology (Xiamen) Co., Ltd.",
    ],
    paragraphs: [
      "Full intrinsic safety compliance for both explosive gas atmospheres (Ex ia IIC T4 Ga) and explosive dust atmospheres (Ex ia IIIC T200 130°C Da) gives industrial buyers verifiable regulatory confidence across hazardous-area tenders.",
    ],
    downloads: [{ label: "CQC Certificate & Annex Scan (PDF)", size: "2.4 MB" }],
  },
  {
    slug: "adhoc-2",
    tab: "adhoc",
    categoryLabel: "QUALITY & COMPLIANCE",
    title: "EU CE Conformity & EN 61326-1 / EN 61010-1 EMC Compliance Verified for Export Series",
    dateIso: "2026-05-15",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/camp-xiamen-lab.jpg`,
    imageAlt: "HSM Sensors Xiamen testing and EMC validation lab",
    highlights: [
      "Full compliance with EN 61326-1 industrial EMC immunity and EN 61010-1 electrical measurement safety standards",
      "Supports international project delivery across Europe, Southeast Asia, Middle East, and the Americas",
    ],
    paragraphs: [
      "HSM Sensors maintains EU CE conformity across its wireless condition monitoring and process instrumentation families, enabling smooth customs clearance and industrial plant commissioning worldwide.",
    ],
    downloads: [{ label: "EU CE Conformity Summary (PDF)", size: "1.1 MB" }],
  },
  {
    slug: "adhoc-3",
    tab: "adhoc",
    categoryLabel: "METROLOGY",
    title: "Accredited Xiamen Institute of Metrology Calibration Traceability Across Production Lines",
    dateIso: "2026-04-20",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/home-area-iot.jpg`,
    imageAlt: "Precision industrial sensor calibration workbench",
    graphicLines: ["ISO 9001", "METROLOGY"],
    highlights: [
      "Traceable calibration verification covering vibration amplitude/frequency accuracy, temperature, pressure, and flow",
      "Supported by certified ISO 9001 quality management across R&D, SMT assembly, and outgoing QC",
    ],
    paragraphs: [
      "Every batch of HSM vibration-temperature sensors and process transmitters undergoes strict calibration verification traceable to accredited metrology standards before leaving our Xiamen Jimei factory.",
    ],
    downloads: [{ label: "ISO 9001 & Metrology Calibration Brief (PDF)", size: "1.6 MB" }],
  },
  {
    slug: "adhoc-4",
    tab: "adhoc",
    categoryLabel: "INTELLECTUAL PROPERTY",
    title: "Invention Patents & National Software Copyrights Power HSM's Independent PHM Stack",
    dateIso: "2026-03-12",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/prod-iemcloud-studio.jpg`,
    imageAlt: "HSM IEM-Cloud proprietary diagnostic algorithms",
    highlights: [
      "Independent intellectual property spanning ultra-low-power wireless hardware, APEF filtering, and AI fault diagnosis software",
      "Registered trademarks and National Copyright Administration software copyrights protect long-term enterprise deployments",
    ],
    paragraphs: [
      "HSM Sensors owns its core hardware designs, embedded edge algorithms, and HSM IEM-Cloud software stack end-to-end — guaranteeing responsive customization and long-term firmware security for enterprise customers.",
    ],
    downloads: [{ label: "IP & Patents Overview (PDF)", size: "980 KB" }],
  },
  {
    slug: "adhoc-5",
    tab: "adhoc",
    categoryLabel: "CUSTOMER TRUST",
    title: "Enterprise Adoption Expands Across Chemical, Coal, Power, Auto, Biopharma and Metallurgy",
    dateIso: "2026-08-10",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/home-story-2.jpg`,
    imageAlt: "HSM engineering team collaborating on enterprise rollouts",
    highlights: [
      "Long-term partnerships with Air Products, Air Liquide, CHN Energy, China Huaneng, China Datang, FAW Toyota, Yangtze River Pharma, and Jinchuan Group",
    ],
    paragraphs: [
      "Over 1,000 industrial customers across six strategic sectors now rely on HSM Sensors' wireless condition monitoring and process instrumentation to improve equipment availability and cut maintenance costs.",
    ],
    downloads: [{ label: "Selected Industry Reference Overview (PDF)", size: "2.2 MB" }],
  },
  {
    slug: "adhoc-6",
    tab: "adhoc",
    categoryLabel: "R&D BASE",
    title: "Xiamen Jimei R&D & Intelligent Manufacturing Center Scales Wireless Sensor Production",
    dateIso: "2026-02-24",
    location: "Xiamen, China",
    imageSrc: `${R2_TIER1}/camp-xiamen-lab.jpg`,
    imageAlt: "HSM Xiamen Jimei SMT manufacturing and R&D facility",
    highlights: [
      "Located at Unit 502, No. 586 Hengtian Road, Jimei District, Xiamen — integrating R&D, SMT lines, shaker calibration, and global fulfillment",
    ],
    paragraphs: [
      "Expanded automated SMT assembly and multi-axis vibration shaker calibration capacity in Xiamen ensures rapid lead times for both 6–30 point plant pilots and multi-thousand-sensor enterprise rollouts.",
    ],
    downloads: [{ label: "Xiamen Manufacturing Center Profile (PDF)", size: "1.9 MB" }],
  },
];

export function getPressRelease(slug: string): PressReleaseArticle {
  return pressReleases.find((item) => item.slug === slug) ?? pressReleases[0];
}

/* ==========================================================================
   6. Brand Campaign Page (/new/engineered-to-outrun — 9-Section HSM Narrative)
   ========================================================================== */
export const outrunCampaignData = {
  eyebrow: "HSM SENSORS · XIAMEN, CHINA",
  headline: "SENSE DEEPER. RUN LONGER.",
  subtitle:
    "Wireless connectivity & AI predictive maintenance — 180,000+ deployed sensors safeguarding 80,000+ critical industrial machines",
  videoSrc: `${R2_VIDEOS}/vid-campaign-hero.mp4?v=2`,
  heroPoster: `${R2_TIER1}/camp-hero-poster.jpg`,
  quoteSection: {
    quote:
      "“RELIABILITY IS NOT ABOUT REACTING FASTER TO BREAKDOWNS — IT IS ABOUT HEARING THE EARLIEST MICRO-VIBRATION WEEKS BEFORE A MACHINE EVER STOPS.”",
    attribution: "HSM Sensors Chief Engineering & PHM Architecture Team — Xiamen R&D Center",
    imageSrc: `${R2_TIER1}/camp-quote-engineer.jpg`,
    imageAlt: "HSM Sensors chief reliability engineer holding brushed-titanium wireless sensor",
    ctaLabel: "Explore 18 industry solutions",
    ctaHref: "/new/industries",
  },
  heroVideoSpotlight: {
    title: "Watch how HSM wireless sensing & AI diagnostics transform plant reliability",
    posterSrc: `${R2_TIER1}/camp-spotlight-poster.jpg`,
    videoSrc: `${R2_VIDEOS}/vid-campaign-hero.mp4?v=2`,
  },
  skiesSplit: {
    heading: "ENGINEERED, CALIBRATED & CERTIFIED IN XIAMEN",
    body: "From independent PCB & firmware R&D to automated SMT assembly, multi-axis vibration shaker calibration, and CQC Dual Gas & Dust Ex ia certification (CQCIT26.0267X), HSM Sensors Technology (Xiamen) Co., Ltd. delivers verifiable industrial quality trusted by 1,000+ enterprise plants.",
    imageSrc: `${R2_TIER1}/camp-xiamen-lab.jpg`,
    imageAlt: "HSM Sensors precision electronics and calibration facility in Xiamen",
    ctaLabel: "Read our architecture brief",
    ctaHref: "/new/stories/energy-resilience-and-decarbonization",
  },
  featureBanner: {
    eyebrow: "PROVEN AT INDUSTRIAL SCALE",
    heading: "180,000+ SENSORS · 80,000+ MACHINES · 900,000+ HEALTH REPORTS",
    body: "Every day across chemical refineries, coal washeries, power stations, automotive plants, biopharma campuses, and non-ferrous smelters, HSM wireless vibration-temperature nodes and 66 process instruments turn raw physical signals into closed-loop operational certainty.",
    imageSrc: `${R2_TIER1}/prod-iemcloud-room.jpg`,
    ctaLabel: "Explore HSM-WZ Ultra",
    ctaHref: "/new/products/gofa",
  },
  manifesto: {
    heading: "FOUR STANDARDIZED PILOT PACKAGES BUILT FOR RAPID ROI",
    body: "Skip multi-year wired retrofits. Deploy proven 6–30 point HSM wireless monitoring pilots directly on priority pumps, fans, motors, and vibrating screens — scaling cleanly across entire enterprises once value is proven.",
    ctaLabel: "Watch overview film",
  },
  tabs: [
    {
      id: "power-us",
      label: "Chemical Pilots",
      title: "Chemical Pump-Farm Health Monitoring Pilot (8 / 15 / 30 Points)",
      body: "Ex ia IIC T4 Ga wireless vibration-temperature-acoustic nodes streaming 262,144-point waveforms live — catching bearing wear weeks ahead of unplanned shutdowns.",
      imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
      ctaLabel: "Explore Chemical Solutions",
      ctaHref: "/new/industries/chemical",
      stories: [
        {
          title: "8 / 15 / 30-Point Ex ia Chemical Pump-Farm Health Pilot",
          meta: "CHEMICAL · ZERO TRENCHING",
          excerpt:
            "Cable-free Ex ia IIC T4 Ga deployment across process pumps and drive motors with live 262,144-point waveform streaming and 3D magnetic flux speed.",
          imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
          href: "/new/industries/chemical",
        },
        {
          title: "24 kHz Ultra-Wideband Bearing & Acoustic Voiceprint Diagnostics",
          meta: "HSM-WZ222-EX",
          excerpt: "Early inner/outer-race spalling visibility before temperature spikes.",
          imageSrc: `${R2_TIER1}/prod-wz-ultra-studio.jpg`,
          href: "/new/products/gofa",
        },
        {
          title: "CQC Dual Gas & Dust Ex ia Certification (CQCIT26.0267X)",
          meta: "INTRINSIC SAFETY",
          excerpt: "Verified compliance for Zone 0 gas and Zone 20 combustible dust areas.",
          imageSrc: `${R2_TIER1}/home-area-exgas.jpg`,
          href: "/new/news/news-1",
        },
      ],
    },
    {
      id: "protect-us",
      label: "Coal & Screens",
      title: "Coal Washery Pump Room + Split Vibrating-Screen Edition",
      body: "Decoupled armored HSM-WZ Split probes survive extreme vibrating-screen shocks while standard LoRaWAN kits monitor slurry pumps and belt reducers.",
      imageSrc: `${R2_TIER1}/camp-bento-coal.jpg`,
      ctaLabel: "Explore Coal & Mining",
      ctaHref: "/new/industries/mining",
      stories: [
        {
          title: "Split High-Vibration Edition Built Specifically for Coal Vibrating Screens",
          meta: "COAL WASHING · HSM-WZ SPLIT",
          excerpt:
            "Isolate batteries and radios on static beams while armored 43×35 mm probes capture exciter bearing health continuously.",
          imageSrc: `${R2_TIER1}/camp-bento-coal.jpg`,
          href: "/new/industries/mining",
        },
        {
          title: "HSM-WZ223-3P One-to-Three Multi-Probe Collector",
          meta: "HIGH-VIBRATION HARDWARE",
          excerpt: "Monitor three tight-space bearing pedestals from a single IP68 wireless collector.",
          imageSrc: `${R2_TIER1}/prod-split-studio.jpg`,
          href: "/new/products/azipod",
        },
        {
          title: "2 km Private LoRa Coverage Across Slurry Pump Rooms & Belts",
          meta: "HSMWZ-LR01 KIT",
          excerpt: "200 synchronized nodes per explosion-proof base station with zero SIM fees.",
          imageSrc: `${R2_TIER1}/prod-lr01-gateway.jpg`,
          href: "/new/products/emax-3",
        },
      ],
    },
    {
      id: "move-connect-us",
      label: "Power Auxiliaries",
      title: "Power Plant Auxiliary & Pump-Group Blind-Spot Retrofit (6–30 Points)",
      body: "Covers circulating pumps, boiler boosters, oil pumps, and cooling-tower fans without modifying main turbine TSI — fitting cleanly into minor outage windows.",
      imageSrc: `${R2_TIER1}/camp-bento-power.jpg`,
      ctaLabel: "Explore Power Solutions",
      ctaHref: "/new/industries/power-generation",
      stories: [
        {
          title: "6–12 Point Auxiliary Pilot Scaling to 15–30+ Points Across Pump Houses",
          meta: "POWER · AUXILIARY BLIND-SPOT",
          excerpt:
            "IP68 wireless deployment across damp pump rooms and outdoor cooling towers with clear non-TSI boundaries.",
          imageSrc: `${R2_TIER1}/camp-bento-power.jpg`,
          href: "/new/industries/power-generation",
        },
        {
          title: "100 kV Dielectric Fluorescent Fiber-Optic Switchgear Temp",
          meta: "HIGH-VOLTAGE SENSING",
          excerpt: "Direct busbar and transformer hotspot visibility immune to EMI.",
          imageSrc: `${R2_TIER1}/prod-process-fiber.jpg`,
          href: "/new/areas/power-conversion-control",
        },
        {
          title: "Multi-Tier Shift & Plant Health Cockpits in HSM IEM-Cloud",
          meta: "AI DIAGNOSTICS",
          excerpt: "Automated APEF filtering stabilizes baselines across peak-shaving load swings.",
          imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
          href: "/new/products/genix",
        },
      ],
    },
    {
      id: "make-for-us",
      label: "Petrochemical & Process",
      title: "Refinery Long-Cycle Monitoring + 66-SKU Process Instrumentation",
      body: "Combine Ex ia wireless rotating-asset PHM with TDLAS laser methane detection and 316L flow, level, pressure, and temperature instruments.",
      imageSrc: `${R2_TIER1}/camp-bento-petro.jpg`,
      ctaLabel: "Explore Petrochemical",
      ctaHref: "/new/industries/oil-gas",
      stories: [
        {
          title: "Long-Cycle Petrochemical Pump & Compressor Health Monitoring",
          meta: "PETROCHEMICAL · EX IA IIC",
          excerpt:
            "Zero-trenching wireless diagnostics protecting high-consequence refinery units around the clock.",
          imageSrc: `${R2_TIER1}/camp-bento-petro.jpg`,
          href: "/new/industries/oil-gas",
        },
        {
          title: "66-SKU Process Instrumentation: Flow, Level, Pressure & Temp",
          meta: "FACTORY-DIRECT XIAMEN",
          excerpt: "316L thermal flow switches, magnetic level gauges, and 40 MPa controllers.",
          imageSrc: `${R2_TIER1}/prod-process-studio.jpg`,
          href: "/new/products/digital-powertrain",
        },
        {
          title: "0.06 s TDLAS Laser Methane Remote Leak Localization",
          meta: "HAZARDOUS GAS SAFETY",
          excerpt: "Wearable, handheld, and fixed pan-tilt laser detection for tank farms and lines.",
          imageSrc: `${R2_TIER1}/home-area-flowlevel.jpg`,
          href: "/new/areas/renewable-power",
        },
      ],
    },
  ],
  bottomBanner: {
    heading: "START YOUR 6–30 POINT WIRELESS MONITORING PILOT",
    body: "Speak directly with our Xiamen engineering team (Manager Wang +86 183 5022 6317 / Manager Wu +86 136 5500 0701) to book a site survey or request datasheets and CQC Ex ia certificates.",
    imageSrc: `${R2_TIER1}/camp-hero-poster.jpg`,
    ctaLabel: "Contact HSM engineering team",
    ctaHref: "/new/contact",
  },
  followSection: {
    heading: "CONNECT WITH HSM SENSORS",
    body: "HSM Sensors Technology (Xiamen) Co., Ltd. · Unit 502, No. 586 Hengtian Road, Jimei District, Xiamen, Fujian, China. Explore our latest releases, field case studies, and 66-SKU catalogue.",
    imageSrc: `${R2_TIER1}/home-story-2.jpg`,
    imageAlt: "HSM Sensors engineering and customer support team",
  },
};

/* ==========================================================================
   7. Service Network & Direct Sales Directory (13 Regional Hubs — China & Export)
   ========================================================================== */
export interface ChannelPartner {
  readonly id: string;
  readonly name: string;
  readonly country: string;
  readonly city: string;
  readonly addressLines: readonly string[];
  readonly products: readonly string[];
  readonly channelTypes: readonly string[];
  readonly productLine: string;
  readonly expertise: string;
  readonly valueProvider: boolean;
}

export const partnerCountries = [
  "All regions",
  "China",
  "Southeast Asia",
  "Europe",
  "Middle East",
  "North America",
] as const;

export const partnerFilterGroups = {
  productTypes: [
    "Wireless Vibration & PHM",
    "HSM IEM-Cloud AI Platform",
    "Flow & Level Instrumentation",
    "Pressure & Temperature",
    "Ex ia & Laser Methane",
  ],
  productLines: [
    "HSM-WZ Ultra (4G CAT1)",
    "HSMWZ-LR01 (LoRa 2km)",
    "HSM-WZ Split (High-Vib)",
    "HSM Process Suite (66 SKUs)",
  ],
  expertises: [
    "Headquarters R&D & Factory",
    "Pilot Site Survey & Commissioning",
    "Explosion-Proof System Integration",
    "Global Export & OEM Support",
  ],
} as const;

export const channelPartners: readonly ChannelPartner[] = [
  {
    id: "cp-1",
    name: "HSM Sensors Xiamen Headquarters, R&D & Manufacturing Center",
    country: "China",
    city: "Xiamen",
    addressLines: [
      "Unit 502, No. 586 Hengtian Road, Jimei District",
      "361000 Xiamen, Fujian · China",
      "Manager Wang: +86 183 5022 6317 · Manager Wu: +86 136 5500 0701",
    ],
    products: [
      "Wireless Vibration & PHM",
      "HSM IEM-Cloud AI Platform",
      "Flow & Level Instrumentation",
      "Pressure & Temperature",
      "Ex ia & Laser Methane",
    ],
    channelTypes: ["Headquarters R&D & Factory", "Pilot Site Survey & Commissioning"],
    productLine: "HSM-WZ Ultra (4G CAT1)",
    expertise: "Headquarters R&D & Factory",
    valueProvider: true,
  },
  {
    id: "cp-2",
    name: "HSM East China Chemical & Biopharma Engineering Hub",
    country: "China",
    city: "Shanghai / Jiangsu",
    addressLines: [
      "Yangtze River Delta Chemical & Pharmaceutical Service Corridor",
      "Shanghai · Suzhou · Nanjing · Ningbo",
      "Direct Engineering Desk: +86 183 5022 6317",
    ],
    products: ["Wireless Vibration & PHM", "HSM IEM-Cloud AI Platform", "Ex ia & Laser Methane"],
    channelTypes: ["Pilot Site Survey & Commissioning", "Explosion-Proof System Integration"],
    productLine: "HSM-WZ Ultra (4G CAT1)",
    expertise: "Pilot Site Survey & Commissioning",
    valueProvider: true,
  },
  {
    id: "cp-3",
    name: "HSM North China Power & Energy Auxiliary Service Center",
    country: "China",
    city: "Beijing / Tianjin",
    addressLines: [
      "North China Thermal Power, Chemical & Automotive Coverage",
      "Beijing · Tianjin · Tangshan · Shijiazhuang",
      "Direct Engineering Desk: +86 136 5500 0701",
    ],
    products: ["Wireless Vibration & PHM", "HSM IEM-Cloud AI Platform", "Pressure & Temperature"],
    channelTypes: ["Pilot Site Survey & Commissioning"],
    productLine: "HSMWZ-LR01 (LoRa 2km)",
    expertise: "Pilot Site Survey & Commissioning",
    valueProvider: true,
  },
  {
    id: "cp-4",
    name: "HSM Coal & Washery Field Team (Anhui / Shanxi / Inner Mongolia)",
    country: "China",
    city: "Huainan / Taiyuan",
    addressLines: [
      "Dedicated Vibrating Screen Split & Slurry Pump Room Commissioning Team",
      "Huainan · Taiyuan · Ordos · Yulin",
      "Direct Engineering Desk: +86 183 5022 6317",
    ],
    products: ["Wireless Vibration & PHM", "Ex ia & Laser Methane"],
    channelTypes: ["Explosion-Proof System Integration", "Pilot Site Survey & Commissioning"],
    productLine: "HSM-WZ Split (High-Vib)",
    expertise: "Explosion-Proof System Integration",
    valueProvider: true,
  },
  {
    id: "cp-5",
    name: "HSM South China Petrochemical & Data Center Hub",
    country: "China",
    city: "Guangzhou / Shenzhen",
    addressLines: [
      "Greater Bay Area Refining, Cooling & Process Automation Support",
      "Guangzhou · Shenzhen · Huizhou · Zhanjiang",
      "Direct Engineering Desk: +86 136 5500 0701",
    ],
    products: ["Wireless Vibration & PHM", "Flow & Level Instrumentation", "Pressure & Temperature"],
    channelTypes: ["Pilot Site Survey & Commissioning"],
    productLine: "HSM Process Suite (66 SKUs)",
    expertise: "Pilot Site Survey & Commissioning",
    valueProvider: true,
  },
  {
    id: "cp-6",
    name: "HSM Northwest Metallurgy, Chemical & Coal Engineering Hub",
    country: "China",
    city: "Xi'an / Lanzhou",
    addressLines: [
      "Serving Shaanxi, Gansu, Ningxia & Xinjiang Heavy Industry",
      "Xi'an · Lanzhou · Jinchang · Urumqi",
      "Direct Engineering Desk: +86 183 5022 6317",
    ],
    products: ["Wireless Vibration & PHM", "HSM IEM-Cloud AI Platform", "Ex ia & Laser Methane"],
    channelTypes: ["Explosion-Proof System Integration"],
    productLine: "HSM-WZ Split (High-Vib)",
    expertise: "Explosion-Proof System Integration",
    valueProvider: true,
  },
  {
    id: "cp-7",
    name: "HSM Southwest Chemical, Power & Biopharma Service Team",
    country: "China",
    city: "Chengdu / Chongqing",
    addressLines: [
      "Sichuan & Chongqing Process Industries and Hydropower Auxiliaries",
      "Chengdu · Chongqing · Kunming",
      "Direct Engineering Desk: +86 136 5500 0701",
    ],
    products: ["Wireless Vibration & PHM", "Flow & Level Instrumentation"],
    channelTypes: ["Pilot Site Survey & Commissioning"],
    productLine: "HSMWZ-LR01 (LoRa 2km)",
    expertise: "Pilot Site Survey & Commissioning",
    valueProvider: true,
  },
  {
    id: "cp-8",
    name: "HSM Northeast Automotive & Petrochemical Service Center",
    country: "China",
    city: "Changchun / Dalian",
    addressLines: [
      "Automotive Manufacturing, Cold-Climate Refineries & Port Terminals",
      "Changchun · Shenyang · Dalian · Daqing",
      "Direct Engineering Desk: +86 183 5022 6317",
    ],
    products: ["Wireless Vibration & PHM", "Pressure & Temperature"],
    channelTypes: ["Pilot Site Survey & Commissioning"],
    productLine: "HSM-WZ Ultra (4G CAT1)",
    expertise: "Pilot Site Survey & Commissioning",
    valueProvider: true,
  },
  {
    id: "cp-9",
    name: "HSM Central China Industrial Instrumentation & PHM Team",
    country: "China",
    city: "Wuhan / Zhengzhou",
    addressLines: [
      "Steel Mills, Chemical Parks & Municipal Water Infrastructure",
      "Wuhan · Zhengzhou · Changsha",
      "Direct Engineering Desk: +86 136 5500 0701",
    ],
    products: ["Flow & Level Instrumentation", "Wireless Vibration & PHM"],
    channelTypes: ["Pilot Site Survey & Commissioning"],
    productLine: "HSM Process Suite (66 SKUs)",
    expertise: "Pilot Site Survey & Commissioning",
    valueProvider: true,
  },
  {
    id: "cp-10",
    name: "HSM APAC & Southeast Asia Export Engineering Desk",
    country: "Southeast Asia",
    city: "Singapore (Export)",
    addressLines: [
      "Factory-Direct Technical Selection & Sample Dispatch from Xiamen",
      "Serving Singapore · Malaysia · Indonesia · Vietnam · Thailand",
      "Email: 157583564@qq.com",
    ],
    products: ["Wireless Vibration & PHM", "Flow & Level Instrumentation", "Pressure & Temperature"],
    channelTypes: ["Global Export & OEM Support"],
    productLine: "HSM Process Suite (66 SKUs)",
    expertise: "Global Export & OEM Support",
    valueProvider: true,
  },
  {
    id: "cp-11",
    name: "HSM Europe CE-Compliant Industrial Export Desk",
    country: "Europe",
    city: "DACH / EU (Export)",
    addressLines: [
      "CE & EN 61326-1 / EN 61010-1 Compliant Sensor Export & OEM Customization",
      "English Datasheets · Air Express Sample Fulfillment from Xiamen",
      "Email: 157583564@qq.com",
    ],
    products: ["Flow & Level Instrumentation", "Pressure & Temperature", "Wireless Vibration & PHM"],
    channelTypes: ["Global Export & OEM Support"],
    productLine: "HSM Process Suite (66 SKUs)",
    expertise: "Global Export & OEM Support",
    valueProvider: true,
  },
  {
    id: "cp-12",
    name: "HSM Middle East Oil, Gas & Desalination Export Desk",
    country: "Middle East",
    city: "UAE / Saudi Arabia (Export)",
    addressLines: [
      "Hazardous-Area Wireless PHM, Laser Methane & High-Temp Process Sensors",
      "Direct Engineering Support from Xiamen Headquarters",
      "Email: 157583564@qq.com",
    ],
    products: ["Ex ia & Laser Methane", "Wireless Vibration & PHM", "Flow & Level Instrumentation"],
    channelTypes: ["Global Export & OEM Support"],
    productLine: "HSM-WZ Ultra (4G CAT1)",
    expertise: "Global Export & OEM Support",
    valueProvider: true,
  },
  {
    id: "cp-13",
    name: "HSM Americas OEM & Industrial Sensor Export Desk",
    country: "North America",
    city: "USA / Canada (Export)",
    addressLines: [
      "Custom Process Threads (NPT/G), 4–20 mA / RS485 & Evaluation Samples",
      "Direct Factory Pricing from HSM Sensors Xiamen",
      "Email: 157583564@qq.com",
    ],
    products: ["Flow & Level Instrumentation", "Pressure & Temperature", "HSM IEM-Cloud AI Platform"],
    channelTypes: ["Global Export & OEM Support"],
    productLine: "HSM Process Suite (66 SKUs)",
    expertise: "Global Export & OEM Support",
    valueProvider: true,
  },
];
