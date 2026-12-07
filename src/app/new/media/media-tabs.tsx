"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { CmsSiteLocale } from "@/lib/cms/types";
import {
  pressReleases as defaultPressReleases,
  type PressReleaseArticle,
  type PressTabId,
} from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { SlidingTabs } from "../components/sliding-tabs";

export function MediaPressTabs({
  items,
  locale = "en",
}: {
  items?: readonly PressReleaseArticle[];
  locale?: CmsSiteLocale;
}) {
  const ui = getNewFreshUiDict(locale);
  const tabs = useMemo(
    (): readonly { id: PressTabId; label: string }[] => [
      { id: "group", label: ui.pressTabs.group },
      { id: "trade", label: ui.pressTabs.trade },
      { id: "adhoc", label: ui.pressTabs.adhoc },
    ],
    [ui.pressTabs],
  );
  const [activeTab, setActiveTab] = useState<PressTabId>("group");
  const [direction, setDirection] = useState<1 | -1>(1);
  const source = items && items.length > 0 ? items : defaultPressReleases;
  const visibleItems = source.filter((item) => item.tab === activeTab);

  return (
    <section
      className={styles.newsSection}
      aria-labelledby="nf-media-releases-h2"
    >
      <div className={styles.container}>
        <h2 id="nf-media-releases-h2" className={styles.sectionH2}>
          {ui.pressReleasesH2}
        </h2>

        <SlidingTabs
          tabs={tabs}
          activeId={activeTab}
          onChange={(nextId, dir) => {
            setDirection(dir);
            setActiveTab(nextId as PressTabId);
          }}
          ariaLabel={ui.pressReleasesH2}
          className={subStyles.mediaTabsSpacing}
        />

        <div
          key={activeTab}
          className={`${styles.newsGrid} ${
            direction >= 0
              ? subStyles.tabPanelEnterRight
              : subStyles.tabPanelEnterLeft
          }`}
          role="tabpanel"
        >
          {visibleItems.map((item) => (
            <Link
              key={item.slug}
              href={`/new/news/${item.slug}`}
              className={styles.newsCard}
            >
              <div className={styles.newsThumbWrap}>
                {item.graphicLines ? (
                  <div
                    className={styles.newsBlueGraphic}
                    role="img"
                    aria-label={item.imageAlt}
                  >
                    {item.graphicLines.map((line) => (
                      <span key={line} className={styles.newsBlueGraphicLine}>
                        {line}
                      </span>
                    ))}
                  </div>
                ) : (
                  <img
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    className={styles.newsThumbImg}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                )}
              </div>
              <p className={styles.newsCategory}>{item.categoryLabel}</p>
              <h3 className={styles.newsTitle}>{item.title}</h3>
              <time className={styles.newsDate} dateTime={item.dateIso}>
                {item.dateIso}
              </time>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
