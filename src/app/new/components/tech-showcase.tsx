"use client";

import type { Locale } from '@/lib/i18n/shared';
import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import type { TechShowcaseBlock } from "@/lib/new-fresh/schema";
import styles from "../new-fresh.module.css";
import { ArrowRightIcon } from "./icons";
import { Reveal } from "./reveal";

export function TechShowcase({ data, locale = 'en' }: { locale?: Locale; data: TechShowcaseBlock }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeItem = data.items[activeIndex] ?? data.items[0];

  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((index + 1) % data.items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((index - 1 + data.items.length) % data.items.length);
    }
  }

  return (
    <section className={styles.techSection} aria-labelledby="nf-tech-h2">
      {data.items.map((item, idx) => (
        <img
          key={item.id}
          src={item.imageSrc}
          alt=""
          aria-hidden="true"
          className={`${styles.techBgLayer} ${
            idx === activeIndex ? styles.techBgLayerActive : ""
          }`}
          referrerPolicy="no-referrer"
          loading={idx === 0 ? "eager" : "lazy"}
        />
      ))}

      <div className={styles.techScrim} />

      <div className={styles.techForeground}>
        <div className={styles.container}>
          <Reveal>
            <h2
              id="nf-tech-h2"
              className={`${styles.sectionH2} ${styles.sectionH2Dark}`}
            >
              {data.heading}
            </h2>
          </Reveal>

          <div className={styles.techGrid}>
            <ul
              className={styles.techTabList}
              role="tablist"
              aria-orientation="vertical"
              aria-label={translate(locale, "Flagship technologies")}
            >
              {data.items.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="tab"
                      id={`nf-tech-tab-${item.id}`}
                      aria-selected={isActive}
                      aria-controls={`nf-tech-panel-${item.id}`}
                      className={`${styles.techTabBtn} ${
                        isActive ? styles.techTabBtnActive : ""
                      }`}
                      onClick={() => setActiveIndex(idx)}
                      onKeyDown={(e) => onTabKeyDown(e, idx)}
                    >
                      {isActive && (
                        <ArrowRightIcon
                          size={22}
                          className={styles.techTabArrow}
                        />
                      )}
                      <span>{item.tabLabel}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {activeItem && (
              <div
                key={activeItem.id}
                id={`nf-tech-panel-${activeItem.id}`}
                role="tabpanel"
                aria-labelledby={`nf-tech-tab-${activeItem.id}`}
                className={styles.techDetailPanel}
              >
                <h3
                  className={`${styles.techDetailTitle} ${styles.techStagger1}`}
                >
                  {activeItem.title}
                </h3>
                <p
                  className={`${styles.techDetailDesc} ${styles.techStagger2}`}
                >
                  {activeItem.description}
                </p>
                <div
                  className={`${styles.techDetailCta} ${styles.techStagger3}`}
                >
                  <Link
                    href={activeItem.cta.href}
                    className={styles.pillOutlineDark}
                  >
                    <span>{activeItem.cta.label}</span>
                    <ArrowRightIcon size={18} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
