import { translate, translateLabels } from '@/lib/new-fresh/translate';
import Link from "next/link";
import {
  getPublishedHomeData,
  getPublishedProductLines,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { listAvailableCatalogueSkus } from "@/lib/cms/pim-bridge";
import { globalSubNavLinks } from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { ContactCards } from "../components/contact-cards";
import { ArrowRightIcon } from "../components/icons";
import { NewFreshShell } from "../components/page-shell";
import { Reveal } from "../components/reveal";
import { StoriesGrid } from "../components/stories-grid";
import { ProductsCatalogueShowcase } from "./products-showcase";
import { FeaturedProducts } from "../components/featured-products";

export const dynamic = "force-dynamic";

const FLAGSHIP_BADGES: Record<string, { en: readonly string[]; zh: readonly string[] }> = {
  gofa: {
    en: ["4G CAT1 Direct", "24 kHz Ultra", "262K Waveform", "Ex ia IIC T4 Ga"],
    zh: ["4G CAT1 直连", "24 kHz 超宽频", "262K 波形直播", "气尘双本安防爆"],
  },
  "emax-3": {
    en: ["LoRa 470 MHz", "5-in-1 Sensing", "Up to 2 km", "200 Nodes/GW"],
    zh: ["LoRa 470 MHz", "五参同测含倾角", "远传 2 km", "单网关 200 测点"],
  },
  azipod: {
    en: ["Split Armored Probe", "High-G Screens", "1-to-1 / 1-to-3", "IP68"],
    zh: ["分体铠装探头", "耐超高振动冲击", "一拖一 / 一拖三", "IP68 防护"],
  },
  genix: {
    en: ["FFT & Envelope", "APEF Filtering", "AI LLM Diagnosis", "On-Prem / Cloud"],
    zh: ["FFT / 包络谱", "APEF 自适应降噪", "AI 大模型诊断", "公有云 / 本地私有化"],
  },
  "digital-powertrain": {
    en: ["100 kV Fiber Temp", "HSMUF", "316L / PTFE"],
    zh: ["100 kV 荧光光纤", "HSMUF", "316L / PTFE 定制"],
  },
};

const WIRELESS_MATRIX = {
  headersEn: [
    "Model Series",
    "Architecture",
    "Wireless / Power",
    "Vibration Bandwidth",
    "Explosion-Proof & IP",
    "Best-Fit Equipment",
  ],
  headersZh: [
    "海思迈型号系列",
    "产品形态",
    "通讯方式与续航",
    "振动频响与亮点",
    "防爆与防护等级",
    "典型适用设备",
  ],
  rows: [
    {
      href: "/new/products/gofa",
      en: [
        "HSM-WZ221 / -Ex",
        "All-in-One Standard",
        "4G CAT1 · Up to 3 yrs",
        "3.2 kHz Triaxial + Temp",
        "Ex ia IIC T4 Ga / IIIC · IP68",
        "General chemical pumps, motors & HVAC fans",
      ],
      zh: [
        "HSM-WZ221 / -Ex",
        "一体式标准型",
        "4G CAT1 直连 · 续航 ≤3 年",
        "3.2 kHz 三轴振动 + 测温",
        "气尘双本安 Ex ia · IP68",
        "化工常规机泵、通用电机与暖通风机",
      ],
    },
    {
      href: "/new/products/gofa",
      en: [
        "HSM-WZ222 / -Ex",
        "All-in-One Ultra",
        "4G CAT1 · 262,144-pt Stream",
        "Z 24 kHz / XY 12.8 kHz + 3D Flux + Acoustic",
        "Ex ia IIC T4 Ga / IIIC · IP68",
        "High-speed compressors, turbines & key pumps",
      ],
      zh: [
        "HSM-WZ222 / -Ex",
        "一体式超高频旗舰",
        "4G CAT1 · 262,144 点长波形直播",
        "Z 轴 24 kHz / XY 12.8 kHz + 3D 磁通测速 + 声学",
        "气尘双本安 Ex ia · IP68",
        "高速离心压缩机、关键炼化机泵与精密主轴",
      ],
    },
    {
      href: "/new/products/emax-3",
      en: [
        "HSMWZ-LR01",
        "LoRa 5-in-1 Compact",
        "LoRa 470 MHz · 2 km · 200 pts/GW",
        "≤3 kHz Acc/Vel/Disp + Temp + Tilt (±90°)",
        "Ex ia IIC T4 Ga · IP68 (φ63.7×71 mm)",
        "Air-gapped plants, dense pump farms & mines",
      ],
      zh: [
        "HSMWZ-LR01",
        "LoRa 五合一紧凑型",
        "LoRa 470 MHz · 最远 2 km · 200 点/网关",
        "≤3 kHz 加速度/速度/位移 + 测温 + ±90° 倾角",
        "Ex ia IIC T4 Ga · IP68 (φ63.7×71 mm)",
        "内网隔离工厂、密集机泵群与无 4G 覆盖区",
      ],
    },
    {
      href: "/new/products/azipod",
      en: [
        "HSM-WZ223 / -3P",
        "Split 1-Probe / 3-Probe",
        "4G CAT1 · Up to 3 yrs",
        "Armored 43×35 mm Probe · High-G Shock",
        "Ex ia IIC T4 Ga / IIIC · IP68",
        "Coal vibrating screens, crushers & steel mills",
      ],
      zh: [
        "HSM-WZ223 / -3P",
        "分体高振（一拖一/一拖三）",
        "4G CAT1 · 分体耐强振 · 续航 ≤3 年",
        "43×35 mm 铠装探头 · 专克高冲击高振动",
        "气尘双本安 Ex ia · IP68",
        "洗选煤振动筛、破碎机、热轧与水泥立磨",
      ],
    },
    {
      href: "/new/products/azipod",
      en: [
        "HSM-WZ224",
        "Split LoRaWAN Probe",
        "LoRaWAN Private Mesh · Up to 3 yrs",
        "Armored Probe + External High-Gain Antenna",
        "Ex ia IIC T4 Ga / IIIC · IP68",
        "Shielded subterranean pump pits & tunnels",
      ],
      zh: [
        "HSM-WZ224",
        "分体 LoRaWAN 专网型",
        "LoRaWAN 私有专网 · 外置高增益天线",
        "铠装探头穿墙引出 · 破解金属屏蔽盲区",
        "气尘双本安 Ex ia · IP68",
        "地下泵坑、盾构隧道与金属密闭机舱",
      ],
    },
  ],
};

export default async function ProductsHubPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const locale = await resolveNewFreshLocale(sp.lang);
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";

  const [homeData, catalogueSkus, flagships] = await Promise.all([
    getPublishedHomeData(locale),
    listAvailableCatalogueSkus(locale),
    getPublishedProductLines(locale),
  ]);

  const paths = new Set(flagships.map(item => "/new/products/" + item.slug));
  const matrix = WIRELESS_MATRIX.rows.filter(row => paths.has(row.href));

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: ui.brandShort,
        sectionHref: "/new",
        links: globalSubNavLinks.map((item) => ({
          ...item,
          active: item.label === "Products",
        })),
      }}
      breadcrumbs={[
        { label: ui.home, href: "/new" },
        { label: ui.products },
      ]}
    >
      <div className={styles.container}>
        <div className={subStyles.productIntro}>
          <h1 className={styles.sectionH2}>{ui.products}</h1>
          <a href="#catalogue-66" className={styles.pillPrimary}>
            {translate(locale, "All models ({0})", catalogueSkus.length)}
            <ArrowRightIcon size={18} />
          </a>
        </div>
      </div>
      {homeData && <FeaturedProducts home={homeData} locale={locale} />}
      {homeData && !homeData.hiddenBlocks?.includes("stories") && <StoriesGrid data={homeData.stories} />}
      {flagships.length > 0 && <section
        id="flagship-systems"
        className={subStyles.flagshipHubSection}
        aria-labelledby="nf-flagship-systems-h2"
      >
        <div className={styles.container}>
          <Reveal>
            <p className={styles.storyMeta}>
              {isZh ? "系统方案" : translate(locale, "Solutions")}
            </p>
            <h2
              id="nf-flagship-systems-h2"
              className={styles.sectionH2}
              style={{ marginTop: 10 }}
            >
              {isZh ? "产品与系统" : translate(locale, "Products and systems")}
            </h2>
            <p className={styles.sectionLead}>
              {isZh
                ? `从 24 kHz 宽频 4G CAT1 传感器、2 km 私有 LoRa 五合一节点、分体高振铠装探头，到 HSM IEM-Cloud 工业 AI 诊断平台与 ${catalogueSkus.length} 款成熟过程仪表，全链路自主研发与标定交付。`
                : translate(locale, "From 24 kHz 4G CAT1 direct-to-cloud sensors, 2 km LoRa 5-in-1 kits, and armored split probes to HSM IEM-Cloud AI diagnostics and {0} process instruments — engineered and calibrated in Xiamen.", catalogueSkus.length)}
            </p>
          </Reveal>

          <div className={subStyles.flagshipCardsGrid}>
            {flagships.map((prod) => {
              const badges =
                (isZh
                  ? FLAGSHIP_BADGES[prod.slug]?.zh
                  : translateLabels(FLAGSHIP_BADGES[prod.slug]?.en, locale)) ?? [];
              return (
                <Link
                  key={prod.slug}
                  href={`/new/products/${prod.slug}`}
                  className={subStyles.flagshipCard}
                >
                  <div className={subStyles.flagshipCardMedia}>
                    <img
                      src={prod.overviewImage ?? prod.heroPoster}
                      alt={prod.shortTitle}
                      loading="lazy"
                    />
                  </div>
                  <div className={subStyles.flagshipCardBody}>
                    <span className={subStyles.flagshipCardEyebrow}>
                      {prod.areaName}
                    </span>
                    <h3 className={subStyles.flagshipCardTitle}>
                      {prod.heroTitle}
                    </h3>
                    <p className={subStyles.flagshipCardDesc}>
                      {prod.heroTagline}
                    </p>
                    {badges.length > 0 && (
                      <div className={subStyles.flagshipBadges}>
                        {badges.map((tag) => (
                          <span key={tag} className={subStyles.flagshipBadge}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <span className={subStyles.flagshipCardCta}>
                      <span>{isZh ? "查看详细参数与认证" : translate(locale, "View technical details")}</span>
                      <ArrowRightIcon size={16} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>}

      {matrix.length > 0 && <section
        id="model-matrix"
        className={subStyles.modelMatrixBand}
        aria-labelledby="nf-model-matrix-h2"
      >
        <div className={styles.container}>
          <Reveal>
            <p className={styles.storyMeta}>
              {isZh ? "CQC 防爆认证型号速查（CQCIT26.0267X）" : translate(locale, "CQC EX IA CERTIFIED WIRELESS LINEUP (CQCIT26.0267X)")}
            </p>
            <h2
              id="nf-model-matrix-h2"
              className={styles.sectionH2}
              style={{ marginTop: 10 }}
            >
              {isZh ? "海思迈无线温振传感器选型对照表" : translate(locale, "WIRELESS VIBRATION-TEMPERATURE SELECTION MATRIX")}
            </h2>
          </Reveal>

          <div className={subStyles.specTableWrap}>
            <table className={subStyles.specTable}>
              <thead>
                <tr>
                  {(isZh ? WIRELESS_MATRIX.headersZh : translateLabels(WIRELESS_MATRIX.headersEn, locale)).map(
                    (h) => (
                      <th key={h} scope="col">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => {
                  const cells = isZh ? row.zh : translateLabels(row.en, locale);
                  return (
                    <tr key={cells[0]}>
                      <th scope="row">
                        <Link
                          href={row.href}
                          style={{ color: "var(--nf-blue)", textDecoration: "underline" }}
                        >
                          {cells[0]}
                        </Link>
                      </th>
                      {cells.slice(1).map((val, i) => (
                        <td key={`${cells[0]}-${i}`}>{val}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>}

      <ProductsCatalogueShowcase key={sp.category ?? 'all'} models={catalogueSkus} locale={locale} initialCategory={sp.category} categoryDisplay={homeData?.catalogueCategories} />

      {/* 5. Direct Factory Contact Strip */}
      {homeData && !homeData.hiddenBlocks?.includes("contact") && <ContactCards data={homeData.contact} />}
    </NewFreshShell>
  );
}
