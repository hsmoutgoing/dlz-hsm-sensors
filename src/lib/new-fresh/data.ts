import type { NewFreshPageData } from "./schema";

const R2_TIER1 = "https://hsm-media.caraicrm.com/tier1";
const R2_TIER2 = "https://hsm-media.caraicrm.com/tier2";
const R2_VIDEOS = "https://hsm-media.caraicrm.com/videos";

/**
 * HSM Sensors official English Blueprint dataset for /new.
 * 100% authentic HSM Sensors Technology (Xiamen) Co., Ltd. products, metrics,
 * certifications (CQC Ex ia IIC T4 Ga / Ex ia IIIC T200 130°C Da), and
 * HSM IEM-Cloud predictive maintenance solutions.
 * All 92 bespoke visuals & 10 multi-shot cinema videos hosted on Cloudflare R2.
 */
export const newFreshPageData: NewFreshPageData = {
  header: {
    brandName: "HSM Sensors",
    logoSrc: "/brand/logo.png",
    exploreLabel: "Explore HSM",
    closeLabel: "Close",
    portalHref: "/admin/catalogue",
    megaMenuCategories: [
      {
        id: "what-we-do",
        label: "What we do",
        lead:
          "HSM Sensors Technology (Xiamen) Co., Ltd. engineers intrinsically safe wireless vibration-temperature sensors, HSM IEM-Cloud AI diagnostics, and 66 process measurement instruments — empowering 80,000+ critical industrial machines to run without unplanned downtime.",
        highlights: [
          {
            eyebrow: "OUR MISSION",
            title: "Sense Deeper. Run Longer.",
            body:
              "Wireless connectivity meets AI predictive maintenance — 180,000+ deployed sensors, 900,000+ health reports, and 10,000+ closed-loop fault cases.",
            href: "/new/engineered-to-outrun",
          },
          {
            eyebrow: "FIELD CASE STORIES",
            title: "Zero Unplanned Downtime in Action",
            body:
              "Explore how chemical, coal, power, and petrochemical plants deploy 6–30 point wireless health monitoring pilots without cable trenching.",
            href: "/new/stories/workforce-for-energy-resilience",
          },
          {
            eyebrow: "INDUSTRIAL AI",
            title: "HSM IEM-Cloud Diagnostics",
            body:
              "262,144-point live waveform streaming, FFT & envelope spectra, acoustic mel-spectrograms, APEF filtering, and LLM-assisted fault diagnosis.",
            href: "/new/products/genix",
          },
          {
            eyebrow: "EXPLOSION-PROOF SAFETY",
            title: "Dual Gas & Dust Ex ia Certified",
            body:
              "CQC certified Ex ia IIC T4 Ga & Ex ia IIIC T200 130°C Da (CQCIT26.0267X) built for hazardous Zone 0 / Zone 20 industrial environments.",
            href: "/new/stories/energy-resilience-and-decarbonization",
          },
        ],
      },
      {
        id: "industries",
        label: "Industries we safeguard",
        lead:
          "Proven across 1,000+ industrial plants spanning chemicals, petrochemicals, power generation, coal washing, metallurgy, automotive, and biopharmaceuticals.",
        links: [
          { label: "All 18 Industries Overview", href: "/new/industries" },
          { label: "Chemical Processing", href: "/new/industries/chemical" },
          { label: "Petrochemical & Oil/Gas", href: "/new/industries/oil-gas" },
          { label: "Power Generation Auxiliaries", href: "/new/industries/power-generation" },
          { label: "Coal Washing & Mining", href: "/new/industries/mining" },
          { label: "Metallurgy & Non-Ferrous", href: "/new/industries/metals" },
          { label: "Biopharma & Life Sciences", href: "/new/industries/life-sciences" },
          { label: "Automotive Manufacturing", href: "/new/industries/automotive" },
          { label: "Data Centers & Cooling", href: "/new/industries/data-centers" },
          { label: "Food & Beverage", href: "/new/industries/food-beverage" },
          { label: "Pulp & Paper Mills", href: "/new/industries/pulp-paper" },
          { label: "Cement & Building Materials", href: "/new/industries/cement" },
          { label: "Battery Manufacturing", href: "/new/industries/battery" },
          { label: "Smart Buildings & HVAC", href: "/new/industries/buildings" },
          { label: "Marine & Offshore", href: "/new/industries/marine" },
          { label: "Ports & Bulk Terminals", href: "/new/industries/ports" },
          { label: "Railway & Traction", href: "/new/industries/railway" },
          { label: "Solar & Wind Renewables", href: "/new/industries/solar" },
        ],
      },
      {
        id: "products",
        label: "Products & Systems",
        lead:
          "Full-stack sensing from Ex ia wireless vibration-temperature sensors and industrial gateways to HSM IEM-Cloud AI software and 66 process instruments.",
        links: [
          { label: "All Products & 66-SKU Showcase", href: "/new/products" },
          { label: "Wireless Vibration & PHM", href: "/new/areas/electrification" },
          { label: "HSM IEM-Cloud AI Platform", href: "/new/areas/automation" },
          { label: "Flow & Level Instrumentation", href: "/new/areas/motion" },
          { label: "Pressure & Temperature", href: "/new/areas/power-conversion-control" },
          { label: "Ex ia Safety & Laser Methane", href: "/new/areas/renewable-power" },
          { label: "Displacement, Optics & IIoT", href: "/new/areas/robotics" },
          { label: "HSM-WZ Ultra (4G CAT1 24kHz)", href: "/new/products/gofa" },
          { label: "HSMWZ-LR01 (LoRa 2km Kit)", href: "/new/products/emax-3" },
          { label: "HSM IEM-Cloud AI Suite", href: "/new/products/genix" },
          { label: "HSM-WZ Split (High-Vibration)", href: "/new/products/azipod" },
          { label: "HSM Process Sensors (66 SKUs)", href: "/new/products/digital-powertrain" },
          { label: "Service Network & Direct Sales", href: "/new/where-to-buy" },
        ],
      },
      {
        id: "about",
        label: "About HSM Sensors",
        lead:
          "Headquartered in Xiamen Jimei District, HSM Sensors integrates independent R&D, precision SMT manufacturing, metrology calibration, and AI fault diagnostics.",
        highlights: [
          {
            eyebrow: "BRAND & CAPABILITY",
            title: "Sense Deeper. Run Longer.",
            body:
              "Explore our Xiamen manufacturing center, CQC Ex ia & CE certifications, and proven industrial customer track record.",
            href: "/new/engineered-to-outrun",
          },
          {
            eyebrow: "NEWSROOM",
            title: "News, Releases & Certifications",
            body:
              "Read the latest product launches, CQC explosion-proof milestones, and industry pilot delivery briefings.",
            href: "/new/media",
          },
        ],
      },
      {
        id: "contact",
        label: "Contact HSM",
        lead:
          "Connect directly with our Xiamen application engineers for pilot site surveys, custom probe dimensions, Ex ia certificates, and factory-direct pricing.",
        highlights: [
          {
            eyebrow: "PILOT SURVEY & QUOTE",
            title: "Submit your technical inquiry",
            body:
              "Book a 6–30 point rotating equipment health pilot or request datasheets for our 66-SKU process sensor portfolio.",
            href: "/new/contact",
          },
          {
            eyebrow: "REGIONAL SUPPORT",
            title: "Service Network & Where to Buy",
            body:
              "Locate Xiamen headquarters and regional engineering commissioning centers across China and export markets.",
            href: "/new/where-to-buy",
          },
        ],
      },
    ],
    megaMenuFooterLinks: [
      { label: "News & Media", href: "/new/media" },
      { label: "Case Stories", href: "/new/stories/workforce-for-energy-resilience" },
      { label: "Contact", href: "/new/contact" },
    ],
    search: {
      placeholder: "Search HSM-WZ, HSMWZ-LR01, IEM-Cloud, Ex ia, flow, level...",
      popularSearches: [
        "HSM-WZ Ultra",
        "HSMWZ-LR01",
        "Ex ia IIC T4",
        "HSM IEM-Cloud",
        "coal screen split",
      ],
      popularLinks: [
        {
          title: "HSM-WZ Ultra | 4G CAT1 24kHz Wireless Vibration-Temp Sensor",
          description:
            "262,144-point live streaming waveform, acoustic mel-spectrogram, 3D magnetic flux speed sensing, Ex ia IIC T4 Ga.",
          href: "/new/products/gofa",
        },
        {
          title: "HSMWZ-LR01 | LoRa 5-in-1 Wireless Sensor & Ex Gateway Kit",
          description:
            "Triaxial acceleration, velocity, displacement, temperature & tilt — 2 km range, 200 nodes per gateway, IP68.",
          href: "/new/products/emax-3",
        },
        {
          title: "HSM IEM-Cloud | Equipment Health & AI Fault Diagnosis Platform",
          description:
            "FFT spectrum, envelope demodulation, APEF early warning, LLM diagnostic copilot, and DCS/MES/SCADA integration.",
          href: "/new/products/genix",
        },
        {
          title: "Chemical & Petrochemical Pump Health Pilot Package (8 / 15 / 30 pts)",
          description:
            "Zero-trenching wireless monitoring engineered for long-cycle hazardous chemical pump farms.",
          href: "/new/industries/chemical",
        },
      ],
    },
    regions: [
      {
        id: "apac",
        label: "Asia-Pacific",
        countries: [
          {
            name: "China (Headquarters — Xiamen)",
            languages: [
              { label: "简体中文", href: "#zh-cn" },
              { label: "English", href: "#en-cn" },
            ],
          },
          { name: "Singapore", languages: [{ label: "English", href: "#en-sg" }] },
          { name: "Japan", languages: [{ label: "English", href: "#en-jp" }] },
          { name: "South Korea", languages: [{ label: "English", href: "#en-kr" }] },
          { name: "Malaysia", languages: [{ label: "English", href: "#en-my" }] },
          { name: "Vietnam", languages: [{ label: "English", href: "#en-vn" }] },
          { name: "Australia", languages: [{ label: "English", href: "#en-au" }] },
        ],
      },
      {
        id: "europe",
        label: "Europe",
        countries: [
          { name: "Germany", languages: [{ label: "English", href: "#en-de" }] },
          { name: "United Kingdom", languages: [{ label: "English", href: "#en-gb" }] },
          { name: "France", languages: [{ label: "English", href: "#en-fr" }] },
          { name: "Netherlands", languages: [{ label: "English", href: "#en-nl" }] },
          { name: "Italy", languages: [{ label: "English", href: "#en-it" }] },
          { name: "Spain", languages: [{ label: "English", href: "#en-es" }] },
        ],
      },
      {
        id: "americas",
        label: "Americas",
        countries: [
          { name: "United States", languages: [{ label: "English", href: "#en-us" }] },
          { name: "Canada", languages: [{ label: "English", href: "#en-ca" }] },
          { name: "Brazil", languages: [{ label: "English", href: "#en-br" }] },
          { name: "Mexico", languages: [{ label: "English", href: "#en-mx" }] },
        ],
      },
      {
        id: "mea",
        label: "Middle East & Africa",
        countries: [
          { name: "United Arab Emirates", languages: [{ label: "English", href: "#en-ae" }] },
          { name: "Saudi Arabia", languages: [{ label: "English", href: "#en-sa" }] },
          { name: "South Africa", languages: [{ label: "English", href: "#en-za" }] },
        ],
      },
    ],
  },

  hero: {
    type: "pageheaderpromo",
    eyebrow: "HSM SENSORS · INDUSTRIAL PHM & SENSING",
    headline: "SENSE DEEPER. RUN LONGER.",
    subtitle:
      "Intrinsically safe wireless vibration-temperature sensors, HSM IEM-Cloud AI diagnostics, and precision process instrumentation engineered for zero unplanned downtime",
    cta: {
      label: "Explore our capability",
      href: "/new/engineered-to-outrun",
    },
    videoSrc: `${R2_VIDEOS}/vid-home-hero.mp4?v=2`,
    posterSrc: `${R2_TIER1}/home-hero-poster.jpg`,
  },

  industries: {
    type: "linkscarousel",
    heading: "SAFEGUARDING 80,000+ CRITICAL MACHINES ACROSS HEAVY INDUSTRY",
    subtitle:
      "Over 180,000 sensors deployed across chemical pump farms, power auxiliaries, coal washing screens, metallurgy drives, and sanitary process lines.",
    cta: {
      label: "Explore all 18 industries",
      href: "/new/industries",
    },
    items: [
      {
        id: "chemical",
        title: "Chemical & Petrochemical",
        subtitle: "8 / 15 / 30-point Ex ia pump-farm health monitoring pilots",
        href: "/new/industries/chemical",
        imageSrc: `${R2_TIER1}/home-ind-chemical.jpg`,
        imageAlt: "Modern chemical processing pump manifold instrumented with HSM wireless sensors",
      },
      {
        id: "power-generation",
        title: "Power Plant Auxiliaries",
        subtitle: "6–30 point wireless blind-spot coverage for pumps and fans",
        href: "/new/industries/power-generation",
        imageSrc: `${R2_TIER1}/home-ind-power.jpg`,
        imageAlt: "Power generation cooling water pumps and auxiliary rotating assets",
      },
      {
        id: "mining",
        title: "Coal Washing & Mining",
        subtitle: "Split ultra-high-vibration sensors built for vibrating screens",
        href: "/new/industries/mining",
        imageSrc: `${R2_TIER1}/home-ind-mining.jpg`,
        imageAlt: "Coal washing and mineral processing plant engineers reviewing wireless diagnostics",
      },
      {
        id: "metals",
        title: "Metallurgy & Non-Ferrous",
        subtitle: "Continuous thermal and bearing analytics for mills and cranes",
        href: "/new/industries/metals",
        imageSrc: `${R2_TIER1}/home-ind-metals.jpg`,
        imageAlt: "Metallurgy rolling mill rotating machinery hall",
      },
      {
        id: "life-sciences",
        title: "Biopharma & Clean Process",
        subtitle: "Sanitary dissolved oxygen, pH, flow and cleanroom utility monitoring",
        href: "/new/industries/life-sciences",
        imageSrc: `${R2_TIER1}/home-ind-biopharma.jpg`,
        imageAlt: "Clean biopharmaceutical stainless steel processing hall with precision sensors",
      },
      {
        id: "data-centers",
        title: "Data Centers & Cooling",
        subtitle: "Chilled-water flow, HV fiber-optic temperature and chiller vibration",
        href: "/new/industries/data-centers",
        imageSrc: `${R2_TIER1}/home-ind-datacenter.jpg`,
        imageAlt: "Hyperscale data center thermal and cooling infrastructure",
      },
    ],
  },

  highlights: {
    type: "contenthighlights",
    heading: "FULL-STACK INDUSTRIAL SENSING AND AI PREDICTIVE MAINTENANCE",
    subtitle:
      "From CQC Ex ia certified wireless vibration-temperature nodes to 66 precision process measurement instruments and HSM IEM-Cloud diagnostics — engineered and calibrated in Xiamen.",
    items: [
      {
        id: "electrification",
        tabLabel: "Wireless Vibration & PHM",
        title: "Wireless Vibration & PHM Systems",
        description:
          "Cable-free 4G CAT1, LoRa/LoRaWAN, BLE, WiFi, NB-IoT, RS485, and PoE triaxial vibration-temperature sensors engineered for pumps, motors, fans, compressors, gearboxes, and overhead cranes — rated up to IP68 and Ex ia IIC T4 Ga.",
        href: "/new/areas/electrification",
        imageSrc: `${R2_TIER1}/home-area-phm.jpg`,
        imageAlt: "Reliability engineer inspecting HSM wireless vibration-temperature sensor on electric motor",
      },
      {
        id: "automation",
        tabLabel: "HSM IEM-Cloud AI Platform",
        title: "HSM IEM-Cloud Diagnostics Platform",
        description:
          "Turn raw triaxial waveforms and acoustic signatures into actionable health scores. Features 262,144-point live streaming, FFT/envelope spectra, APEF early warning, LLM-assisted fault diagnosis, and seamless DCS/MES/SCADA integration.",
        href: "/new/areas/automation",
        imageSrc: `${R2_TIER1}/home-area-iemcloud.jpg`,
        imageAlt: "Plant engineer inspecting HSM IEM-Cloud FFT spectrum and health score on rugged tablet",
      },
      {
        id: "motors-drives",
        tabLabel: "Flow & Level Sensing",
        title: "Flow & Level Process Instrumentation",
        description:
          "SUS 316L thermal-dispersion flow switches with zero moving parts, S400 closed-loop flow controllers, float switches, magnetic level gauges, submersible hydrostatic transmitters, and non-contact microwave switches.",
        href: "/new/areas/motion",
        imageSrc: `${R2_TIER1}/home-area-flowlevel.jpg`,
        imageAlt: "316L stainless steel HSM thermal flow switches and level transmitters on industrial pipework",
      },
      {
        id: "power-conversion",
        tabLabel: "Pressure & Temperature",
        title: "Precision Pressure & HV Temperature",
        description:
          "Differential and gauge pressure transmitters (PDD/PCD series up to 40 MPa), Pt100/Pt1000 stainless probes (−200 to +600 °C), and dielectric fluorescent fiber-optic temperature monitoring rated to 100 kV for switchgear.",
        href: "/new/areas/power-conversion-control",
        imageSrc: `${R2_TIER1}/home-area-pressuretemp.jpg`,
        imageAlt: "HSM differential pressure controller and high-voltage fiber-optic temperature sensing unit",
      },
      {
        id: "renewable-power",
        tabLabel: "Ex ia Safety & Laser Gas",
        title: "Explosion-Proof & TDLAS Laser Methane",
        description:
          "Certified Ex ia IIC T4 Ga / Ex ia IIIC T200 130°C Da wireless condition monitoring paired with 0.06 s response tunable-diode laser methane detectors (wearable, handheld, and fixed pan-tilt) for pipelines and tank farms.",
        href: "/new/areas/renewable-power",
        imageSrc: `${R2_TIER1}/home-area-exgas.jpg`,
        imageAlt: "Explosion-proof petrochemical station equipped with HSM Ex ia wireless gateway and laser gas detector",
      },
      {
        id: "robotics",
        tabLabel: "Displacement, Optics & IIoT",
        title: "Displacement, Optics & Industrial Gateways",
        description:
          "Rod, draw-wire (up to 20 m), and non-contact magnetostrictive linear transducers (0.002% FS repeatability), ultrasonic barrels, laser TOF sensors, load cells, and explosion-proof LoRa/4G edge gateways.",
        href: "/new/areas/robotics",
        imageSrc: `${R2_TIER1}/home-area-iot.jpg`,
        imageAlt: "HSM industrial IoT calibration bench with LoRa sensors, gateways, and linear transducers",
      },
    ],
  },

  stories: {
    type: "articlespromo",
    heading: "ENGINEERING CASE STORIES",
    cta: {
      label: "Explore all stories",
      href: "/new/stories/workforce-for-energy-resilience",
    },
    featured: {
      id: "workforce-energy-resilience",
      kind: "FIELD CASE STORY",
      dateLabel: "OCT 2026",
      title: "Eliminating Unplanned Pump Stops in Hazardous Chemical Zones Without Cable Trenching",
      excerpt:
        "How 8 / 15 / 30-point wireless vibration-temperature pilots with 262,144-point live streaming waveforms catch early bearing degradation weeks before forced shutdowns.",
      href: "/new/stories/workforce-for-energy-resilience",
      imageSrc: `${R2_TIER1}/home-story-1.jpg`,
      imageAlt: "Engineers evaluating HSM wireless vibration sensor deployment on test motor bench",
    },
    secondary: [
      {
        id: "career-development",
        kind: "FIELD CASE STORY",
        dateLabel: "SEP 2026",
        title: "Split High-Vibration Sensing for Coal Screens and Auxiliary Blind-Spot Coverage in Power Plants",
        excerpt:
          "Why severe vibrating screens demand separated probes while power plant auxiliaries thrive on modular 6–30 point wireless retrofits during short maintenance windows.",
        href: "/new/stories/learn-connect-grow-career-development",
        imageSrc: `${R2_TIER1}/home-story-2.jpg`,
        imageAlt: "HSM Xiamen reliability engineers reviewing FFT vibration diagnostics together",
      },
      {
        id: "low-carbon-energy",
        kind: "ENGINEERING BRIEF",
        dateLabel: "AUG 2026",
        title: "From CQC Dual Ex ia Certification to Closed-Loop AI Maintenance Across 80,000+ Assets",
        excerpt:
          "Inside HSM Sensors' end-to-end architecture uniting intrinsic safety, 3-year ultra-low-power wireless telemetry, and HSM IEM-Cloud expert diagnosis.",
        href: "/new/stories/energy-resilience-and-decarbonization",
        imageSrc: `${R2_TIER1}/home-story-3.jpg`,
        imageAlt: "Clean modern chemical and power facility operating with continuous predictive monitoring",
      },
    ],
  },

  news: {
    type: "newsgridpromo",
    heading: "LATEST HSM SENSORS NEWS",
    cta: {
      label: "View all announcements",
      href: "/new/media",
    },
    items: [
      {
        id: "news-1",
        category: "CERTIFICATION MILESTONE",
        title: "HSM-WZ Wireless Vibration-Temperature Series Achieves CQC Dual Gas & Dust Ex ia Certification",
        dateIso: "2026-06-29",
        href: "/new/news/news-1",
        imageSrc: `${R2_TIER1}/home-tech-wz-ultra.jpg`,
        imageAlt: "HSM-WZ Ultra explosion-proof wireless vibration-temperature sensor",
      },
      {
        id: "news-2",
        category: "PRODUCT LAUNCH",
        title: "HSM-WZ Ultra 4G CAT1 Sensor Delivers 24 kHz Bandwidth and 262,144-Point Live Waveform Streaming",
        dateIso: "2026-09-18",
        href: "/new/news/news-2",
        imageSrc: `${R2_TIER1}/prod-wz-ultra-highlight.jpg`,
        imageAlt: "HSM-WZ Ultra capturing 24 kHz wideband bearing vibration waveform",
      },
      {
        id: "news-3",
        category: "PLATFORM UPGRADE",
        title: "HSM IEM-Cloud Introduces AI LLM Fault Diagnosis Copilot and Acoustic Mel-Spectrogram Analysis",
        dateIso: "2026-10-12",
        href: "/new/news/news-3",
        imageSrc: `${R2_TIER1}/prod-iemcloud-dashboard.jpg`,
        imageAlt: "HSM IEM-Cloud AI diagnostics and FFT spectrum dark dashboard",
      },
      {
        id: "news-4",
        category: "SCALE MILESTONE",
        title: "180,000+ Sensors Deployed and 900,000+ Equipment Health Reports Issued Nationwide",
        dateIso: "2026-10-28",
        href: "/new/news/news-4",
        imageAlt: "180,000+ deployed HSM sensors milestone graphic",
        graphicLines: ["180,000+", "SENSORS LIVE"],
      },
      {
        id: "news-5",
        category: "PRODUCT LAUNCH",
        title: "HSMWZ-LR01 LoRa 5-in-1 Wireless Sensor and Explosion-Proof Gateway Kit Launches for 2 km Plant Coverage",
        dateIso: "2026-11-06",
        href: "/new/news/news-5",
        imageSrc: `${R2_TIER1}/prod-lr01-gateway.jpg`,
        imageAlt: "HSMWZ-LR01 LoRa sensor paired with explosion-proof and outdoor base stations",
      },
      {
        id: "news-6",
        category: "INDUSTRY PILOT",
        title: "Standardized 8 / 15 / 30-Point Pump Health Pilot Packages Accelerate Predictive Maintenance Rollouts",
        dateIso: "2026-11-22",
        href: "/new/news/news-6",
        imageSrc: `${R2_TIER1}/camp-bento-chemical.jpg`,
        imageAlt: "Chemical pump manifold monitored by HSM wireless condition monitoring pilot",
      },
    ],
  },

  technology: {
    type: "richcontenthighlights",
    heading: "FLAGSHIP SENSING & DIAGNOSTIC PLATFORMS",
    items: [
      {
        id: "gofa",
        tabLabel: "HSM-WZ Ultra (4G CAT1)",
        title: "HSM-WZ Ultra · 4G CAT1 Wideband Vibration, Temp & Acoustic",
        description:
          "Direct 4G CAT1 cloud connectivity with zero gateway overhead. Streams up to 262,144-point long waveforms live at up to 24 kHz Z-axis / 12.8 kHz XY bandwidth, adds 3D magnetic flux speed detection, acoustic mel-spectrograms, IP68 protection, and Ex ia IIC T4 Ga intrinsic safety.",
        cta: { label: "Explore HSM-WZ Ultra", href: "/new/products/gofa" },
        imageSrc: `${R2_TIER1}/home-tech-wz-ultra.jpg`,
        imageAlt: "HSM-WZ Ultra cylindrical brushed titanium wireless vibration-temperature sensor",
      },
      {
        id: "emax-3",
        tabLabel: "HSMWZ-LR01 (LoRa 2km)",
        title: "HSMWZ-LR01 · LoRa 5-in-1 Wireless Sensor & Ex Gateway Kit",
        description:
          "Simultaneous triaxial acceleration, velocity, displacement, surface temperature (−40 to +125 °C), and tilt (±90°). Up to 2 km LoRa 470 MHz transmission, 200 synchronized nodes per gateway, IP68 sealed, Ex ia IIC T4 Ga certified, with explosion-proof and outdoor base stations.",
        cta: { label: "Explore HSMWZ-LR01", href: "/new/products/emax-3" },
        imageSrc: `${R2_TIER1}/home-tech-lr01.jpg`,
        imageAlt: "HSMWZ-LR01 matte-black LoRa wireless sensor mounted on industrial centrifugal pump",
      },
      {
        id: "azipod",
        tabLabel: "HSM-WZ Split (High-Vib)",
        title: "HSM-WZ Split · Separated Probe for Coal Screens & Tight Spaces",
        description:
          "Engineered specifically for severe vibrating screens, crushers, hot gearboxes, and confined housings where integrated units fail. Armored remote probe mounts on the bearing block while the IP68 CAT1 or LoRaWAN collector mounts safely off-machine — single or 3-probe options.",
        cta: { label: "Explore HSM-WZ Split", href: "/new/products/azipod" },
        imageSrc: `${R2_TIER1}/home-tech-split.jpg`,
        imageAlt: "HSM-WZ Split anodized aluminum collector with armored vibration probe on heavy coal screen",
      },
      {
        id: "genix",
        tabLabel: "HSM IEM-Cloud AI Suite",
        title: "HSM IEM-Cloud · Equipment Health & AI Fault Diagnosis",
        description:
          "Four-tier plant-to-point fleet cockpit combining real-time trend lines, FFT spectra, envelope shock analysis, APEF early-warning filtering, bearing fault library, and AI LLM automated diagnostic reports — deployable on-premise or cloud with DCS/MES/SCADA integration.",
        cta: { label: "Explore HSM IEM-Cloud", href: "/new/products/genix" },
        imageSrc: `${R2_TIER1}/home-tech-iemcloud.jpg`,
        imageAlt: "HSM IEM-Cloud AI vibration spectrum and predictive maintenance visualization",
      },
      {
        id: "digital-powertrain",
        tabLabel: "HSM Process Suite (66 SKUs)",
        title: "HSM Process Sensors · Flow, Level, Pressure, Temp & Laser Gas",
        description:
          "Factory-direct Xiamen catalogue of 66 proven industrial instruments: thermal flow switches, magnetic & magnetostrictive level transmitters, 40 MPa pressure controllers, 100 kV fluorescent fiber-optic temperature systems, TDLAS laser methane detectors, and linear displacement sensors.",
        cta: { label: "Explore Process Suite", href: "/new/products/digital-powertrain" },
        imageSrc: `${R2_TIER1}/home-tech-process.jpg`,
        imageAlt: "HSM 316L stainless steel industrial flow, level, pressure and displacement sensor suite",
      },
    ],
  },

  contact: {
    type: "links",
    heading: "GET IN TOUCH WITH HSM SENSORS",
    items: [
      {
        id: "inquiry",
        title: "Planning a 6–30 point wireless monitoring pilot?",
        cta: { label: "Request pilot survey", href: "/new/contact" },
        imageSrc: `${R2_TIER2}/home-contact-1.jpg`,
        imageAlt: "HSM application engineer ready for technical consultation",
      },
      {
        id: "where-to-buy",
        title: "Need regional commissioning or factory-direct samples?",
        cta: { label: "Explore service network", href: "/new/where-to-buy" },
        imageSrc: `${R2_TIER2}/home-contact-2.jpg`,
        imageAlt: "Engineer locating HSM regional support and direct sales",
      },
      {
        id: "partner-network",
        title: "Download Ex ia certificates and 66-SKU datasheets",
        cta: { label: "Browse full catalogue", href: "/products" },
        imageSrc: `${R2_TIER2}/home-contact-3.jpg`,
        imageAlt: "Long-term industrial engineering partnership",
      },
    ],
  },

  footer: {
    columns: [
      {
        title: "Wireless PHM & AI",
        links: [
          { label: "HSM-WZ Ultra (4G CAT1)", href: "/new/products/gofa" },
          { label: "HSMWZ-LR01 (LoRa 2km)", href: "/new/products/emax-3" },
          { label: "HSM-WZ Split (High-Vibration)", href: "/new/products/azipod" },
          { label: "HSM IEM-Cloud AI Platform", href: "/new/products/genix" },
        ],
      },
      {
        title: "Industry Pilot Packages",
        links: [
          { label: "All 18 Industries", href: "/new/industries" },
          { label: "Chemical Pump Farms", href: "/new/industries/chemical" },
          { label: "Coal Washing & Screens", href: "/new/industries/mining" },
          { label: "Power Plant Auxiliaries", href: "/new/industries/power-generation" },
          { label: "Petrochemical Refineries", href: "/new/industries/oil-gas" },
          { label: "Biopharma & Metallurgy", href: "/new/industries/life-sciences" },
        ],
      },
      {
        title: "Process Instrumentation",
        links: [
          { label: "HSM Process Suite (66 SKUs)", href: "/new/products/digital-powertrain" },
          { label: "Flow & Level Sensing", href: "/new/areas/motion" },
          { label: "Pressure & HV Fiber Temp", href: "/new/areas/power-conversion-control" },
          { label: "Ex ia & Laser Methane", href: "/new/areas/renewable-power" },
          { label: "Full 66-SKU Catalogue", href: "/new/products" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "About HSM Sensors", href: "/new/engineered-to-outrun" },
          { label: "News & Certifications", href: "/new/media" },
          { label: "Field Case Stories", href: "/new/stories/workforce-for-energy-resilience" },
          { label: "Service Network", href: "/new/where-to-buy" },
          { label: "Contact Xiamen HQ", href: "/new/contact" },
        ],
      },
    ],
    sloganLines: ["SENSE DEEPER", "RUN LONGER"],
    copyright: "© 2026 HSM Sensors Technology (Xiamen) Co., Ltd.",
    legalLinks: [
      { label: "CQC Ex ia Cert: CQCIT26.0267X", href: "/new/news/news-1" },
      { label: "Privacy notice", href: "/privacy" },
      { label: "Terms & legal", href: "/terms" },
    ],
    socials: [
      { id: "linkedin", label: "LinkedIn", href: "#linkedin" },
      { id: "youtube", label: "YouTube", href: "#youtube" },
      { id: "x", label: "WeChat / X", href: "/new/contact" },
    ],
  },
};
