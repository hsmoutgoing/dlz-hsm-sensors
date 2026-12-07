"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ContentHighlightsBlock } from "@/lib/new-fresh/schema";
import styles from "../new-fresh.module.css";
import { ArrowRightIcon } from "./icons";
import { Reveal } from "./reveal";

/**
 * 1:1 ABB ContentHighlights.js motion choreography:
 * - Inactive left tabs smoothly nudge right (+14px) on hover (200ms easeInOutQuart)
 * - Outgoing card+glass shrinks back & fades (scale 1->0.72, opacity 1->0, 500ms)
 * - Incoming card+glass wipes in from left (translateX -100%->0%, 500ms easeInOutQuart, z-index 10)
 * - 100% interruptible on rapid clicks via monotonic transitionKey
 */
export function ContentHighlights({ data }: { data: ContentHighlightsBlock }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [transitionKey, setTransitionKey] = useState(0);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeItem = data.items[activeIndex] ?? data.items[0];
  const outgoingItem =
    prevIndex !== null && prevIndex !== activeIndex
      ? data.items[prevIndex]
      : null;

  useEffect(() => {
    data.items.forEach((item) => {
      const img = new window.Image();
      img.referrerPolicy = "no-referrer";
      img.src = item.imageSrc;
    });
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, [data.items]);

  function selectTab(nextIdx: number) {
    if (nextIdx === activeIndex) return;
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    setPrevIndex(activeIndex);
    setActiveIndex(nextIdx);
    setTransitionKey((k) => k + 1);
    clearTimerRef.current = setTimeout(() => {
      setPrevIndex(null);
    }, 540);
  }

  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectTab((index + 1) % data.items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectTab((index - 1 + data.items.length) % data.items.length);
    }
  }

  return (
    <section
      className={styles.highlightsSection}
      aria-labelledby="nf-highlights-h2"
    >
      <div className={styles.container}>
        <Reveal>
          <h2 id="nf-highlights-h2" className={styles.sectionH2}>
            {data.heading}
          </h2>
          <p className={styles.sectionLead}>{data.subtitle}</p>
        </Reveal>

        <div className={styles.highlightsSplit}>
          <ul
            className={styles.highlightsTabList}
            role="tablist"
            aria-orientation="vertical"
            aria-label="Business areas"
          >
            {data.items.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="tab"
                    id={`nf-hl-tab-${item.id}`}
                    aria-selected={isActive}
                    aria-controls={`nf-hl-panel-${item.id}`}
                    className={`${styles.highlightsTabBtn} ${
                      isActive ? styles.highlightsTabBtnActive : ""
                    }`}
                    onClick={() => selectTab(idx)}
                    onKeyDown={(e) => onTabKeyDown(e, idx)}
                  >
                    {isActive && (
                      <ArrowRightIcon
                        size={20}
                        className={styles.highlightsTabArrow}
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
              id={`nf-hl-panel-${activeItem.id}`}
              role="tabpanel"
              aria-labelledby={`nf-hl-tab-${activeItem.id}`}
              className={styles.highlightsStage}
            >
              {/* Outgoing panel: shrinks back & fades out behind incoming wipe */}
              {outgoingItem && (
                <div
                  key={`out-${outgoingItem.id}-${transitionKey}`}
                  className={`${styles.highlightsLayer} ${styles.highlightsLayerOutgoing}`}
                  aria-hidden="true"
                >
                  <img
                    src={outgoingItem.imageSrc}
                    alt=""
                    className={styles.highlightsLayerImg}
                    referrerPolicy="no-referrer"
                  />
                  <div className={styles.highlightsGlassOverlay}>
                    <div>
                      <h3 className={styles.highlightsGlassTitle}>
                        {outgoingItem.title}
                      </h3>
                      <p className={styles.highlightsGlassDesc}>
                        {outgoingItem.description}
                      </p>
                    </div>
                    <span className={styles.highlightsGlassArrow}>
                      <ArrowRightIcon size={24} />
                    </span>
                  </div>
                </div>
              )}

              {/* Incoming / Active panel: wipes in from left (-100% -> 0) over outgoing */}
              <Link
                key={`in-${activeItem.id}-${transitionKey}`}
                href={activeItem.href}
                className={`${styles.highlightsLayer} ${
                  transitionKey > 0
                    ? styles.highlightsLayerIncoming
                    : styles.highlightsLayerStatic
                }`}
              >
                <img
                  src={activeItem.imageSrc}
                  alt={activeItem.imageAlt}
                  className={styles.highlightsLayerImg}
                  referrerPolicy="no-referrer"
                />

                <div className={styles.highlightsGlassOverlay}>
                  <div>
                    <h3 className={styles.highlightsGlassTitle}>
                      {activeItem.title}
                    </h3>
                    <p className={styles.highlightsGlassDesc}>
                      {activeItem.description}
                    </p>
                  </div>
                  <span
                    className={styles.highlightsGlassArrow}
                    aria-hidden="true"
                  >
                    <ArrowRightIcon size={24} />
                  </span>
                </div>
              </Link>

              {/* Preload remaining images invisibly so slide-in is instant with zero blank frame */}
              <div className={styles.srPreload} aria-hidden="true">
                {data.items.map((item) => (
                  <img
                    key={`pre-${item.id}`}
                    src={item.imageSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
