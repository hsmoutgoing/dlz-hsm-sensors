import { translate } from '@/lib/new-fresh/translate';
import type { CmsSiteLocale } from "@/lib/cms/types";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import { Reveal } from "./reveal";

interface EnterpriseCustomer {
  readonly sectorEn: string;
  readonly sectorZh: string;
  readonly nameEn: string;
  readonly nameZh: string;
}

export const HSM_ENTERPRISE_CUSTOMERS: readonly EnterpriseCustomer[] = [
  { sectorEn: "Chemical", sectorZh: "化工行业", nameEn: "Air Products", nameZh: "美国空气化工" },
  { sectorEn: "Chemical", sectorZh: "化工行业", nameEn: "Air Liquide", nameZh: "法国液化空气" },
  { sectorEn: "Chemical", sectorZh: "化工行业", nameEn: "Xuyang Group", nameZh: "旭阳集团" },
  { sectorEn: "Chemical", sectorZh: "化工行业", nameEn: "Junzheng Group", nameZh: "君正集团" },
  { sectorEn: "Coal & Energy", sectorZh: "煤炭行业", nameEn: "CHN Energy", nameZh: "国家能源集团" },
  { sectorEn: "Coal & Energy", sectorZh: "煤炭行业", nameEn: "Huainan Mining", nameZh: "淮南矿业" },
  { sectorEn: "Coal & Energy", sectorZh: "煤炭行业", nameEn: "Jingyuan Coal Group", nameZh: "靖远煤业集团" },
  { sectorEn: "Power", sectorZh: "电力行业", nameEn: "China Huaneng", nameZh: "中国华能" },
  { sectorEn: "Power", sectorZh: "电力行业", nameEn: "China Datang", nameZh: "中国大唐" },
  { sectorEn: "Automotive", sectorZh: "汽车行业", nameEn: "FAW Toyota", nameZh: "一汽丰田" },
  { sectorEn: "Automotive", sectorZh: "汽车行业", nameEn: "Shaanxi Auto (SHACMAN)", nameZh: "陕汽集团" },
  { sectorEn: "Biopharma", sectorZh: "生物医药", nameEn: "Yangtze River Pharma", nameZh: "扬子江药业集团" },
  { sectorEn: "Biopharma", sectorZh: "生物医药", nameEn: "Cathay Biotech", nameZh: "凯赛生物" },
  { sectorEn: "Biopharma", sectorZh: "生物医药", nameEn: "CanSinoBIO", nameZh: "康希诺生物" },
  { sectorEn: "Metallurgy", sectorZh: "冶金行业", nameEn: "Jinchuan Group", nameZh: "金川集团" },
];

export function EnterpriseCustomersStrip({
  locale = "en",
}: {
  locale?: CmsSiteLocale;
}) {
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";

  return (
    <section
      className={styles.customersSection}
      aria-labelledby="nf-hsm-customers-h2"
    >
      <div className={styles.container}>
        <Reveal>
          <p className={styles.storyMeta}>{ui.customersStripEyebrow}</p>
          <h2
            id="nf-hsm-customers-h2"
            className={styles.sectionH2}
            style={{ marginTop: 10 }}
          >
            {ui.customersStripHeading}
          </h2>
          <p className={styles.sectionLead}>{ui.customersStripSub}</p>
        </Reveal>

        <div className={styles.customersGrid}>
          {HSM_ENTERPRISE_CUSTOMERS.map((client) => (
            <div key={client.nameEn} className={styles.customerTile}>
              <span className={styles.customerSectorTag}>
                {isZh ? client.sectorZh : translate(locale, client.sectorEn)}
              </span>
              <span className={styles.customerName}>
                {isZh ? client.nameZh : client.nameEn}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
