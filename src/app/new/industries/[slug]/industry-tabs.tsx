"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { CmsSiteLocale } from "@/lib/cms/types";
import type { IndustryDetailData } from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../../new-fresh.module.css";
import subStyles from "../../subpages.module.css";
import { ArrowRightIcon } from "../../components/icons";
import { SlidingTabs } from "../../components/sliding-tabs";

export function IndustrySolutionsTabs({
  data,
  locale = "en",
}: {
  data: IndustryDetailData;
  locale?: CmsSiteLocale;
}) {
  const ui = getNewFreshUiDict(locale);
  const [activeId, setActiveId] = useState(data.solutionTabs[0]?.id ?? "");
  const [direction, setDirection] = useState<1 | -1>(1);

  const tabs = useMemo(
    () => data.solutionTabs.map((t) => ({ id: t.id, label: t.label })),
    [data.solutionTabs],
  );

  const active =
    data.solutionTabs.find((tab) => tab.id === activeId) ?? data.solutionTabs[0];

  return (
    <section className={subStyles.manifestoBand}>
      <div className={styles.container}>
        <h2 className={styles.sectionH2}>
          {`${ui.solutionsForPrefix}${locale === "zh" ? data.name : data.name.toUpperCase()}${ui.solutionsForSuffix}`}
        </h2>

        <SlidingTabs
          tabs={tabs}
          activeId={active?.id ?? ""}
          onChange={(nextId, dir) => {
            setDirection(dir);
            setActiveId(nextId);
          }}
          ariaLabel={`${ui.solutionsForPrefix}${data.name}${ui.solutionsForSuffix}`}
        />

        {active && (
          <div
            key={active.id}
            className={`${subStyles.horizontalTabPanel} ${
              direction >= 0
                ? subStyles.tabPanelEnterRight
                : subStyles.tabPanelEnterLeft
            }`}
            role="tabpanel"
          >
            <div className={subStyles.campaignPhotoWrap}>
              <img
                src={active.imageSrc}
                alt={active.title}
                referrerPolicy="no-referrer"
              />
            </div>
            <div className={subStyles.splitIntroBody}>
              <h3 className={styles.cardH3}>{active.title}</h3>
              <p>{active.body}</p>
              <Link href={active.ctaHref === "/new/contact" ? `/new/contact?industry=${encodeURIComponent(data.slug)}` : active.ctaHref} className={styles.pillPrimary}>
                <span>{active.ctaLabel}</span>
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
