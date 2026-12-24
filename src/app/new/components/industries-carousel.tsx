"use client";

import type { Locale } from '@/lib/i18n/shared';
import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { IndustriesCarouselBlock } from "@/lib/new-fresh/schema";
import styles from "../new-fresh.module.css";
import { ArrowLeftIcon, ArrowRightIcon } from "./icons";
import { Reveal } from "./reveal";

const CARD_STEP = 404 * 3; // 3 cards x (400px + 4px gap) — matches ABB's 1204px shift on 1440px

export function IndustriesCarousel({ data, locale = 'en' }: { locale?: Locale; data: IndustriesCarouselBlock }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const [maxOffset, setMaxOffset] = useState(0);

  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const max = Math.max(0, track.scrollWidth - viewport.clientWidth);
    setMaxOffset(max);
    setOffset((prev) => Math.min(prev, max));
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (viewportRef.current) ro.observe(viewportRef.current);
    if (trackRef.current) ro.observe(trackRef.current);
    return () => ro.disconnect();
  }, [measure]);

  const canPrev = offset > 2;
  const canNext = offset < maxOffset - 2;

  function slideBy(direction: -1 | 1) {
    const viewport = viewportRef.current;
    if (viewport && window.innerWidth <= 767) {
      viewport.scrollBy({ left: direction * 300, behavior: "smooth" });
      return;
    }
    setOffset((prev) => {
      const next = prev + direction * CARD_STEP;
      return Math.max(0, Math.min(maxOffset, next));
    });
  }

  return (
    <section className={styles.industriesSection} aria-labelledby="nf-industries-h2">
      <div className={styles.container}>
        <Reveal>
          <h2 id="nf-industries-h2" className={styles.sectionH2}>
            {data.heading}
          </h2>
          <p className={styles.sectionLead}>{data.subtitle}</p>
        </Reveal>

        <div className={styles.carouselControlsRow}>
          <button
            type="button"
            className={styles.carouselArrowBtn}
            aria-label={translate(locale, "Previous industries")}
            disabled={!canPrev}
            onClick={() => slideBy(-1)}
          >
            <ArrowLeftIcon size={24} />
          </button>
          <button
            type="button"
            className={styles.carouselArrowBtn}
            aria-label={translate(locale, "Next industries")}
            disabled={!canNext}
            onClick={() => slideBy(1)}
          >
            <ArrowRightIcon size={24} />
          </button>
        </div>
      </div>

      <div ref={viewportRef} className={styles.carouselViewport}>
        <div
          ref={trackRef}
          className={styles.carouselTrack}
          style={{ transform: `translate3d(${-offset}px, 0, 0)` }}
        >
          {data.items.map((item) => (
            <Link key={item.id} href={item.href} className={styles.industryCard}>
              <img
                src={item.imageSrc}
                alt={item.imageAlt}
                className={styles.industryCardImg}
                referrerPolicy="no-referrer"
                loading="lazy"
              />
              <div className={styles.industryCardGlass}>
                <h3 className={styles.industryCardTitle}>{item.title}</h3>
                <p className={styles.industryCardSub}>{item.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className={styles.container}>
        <div className={styles.industriesFooterCta}>
          <Link href={data.cta.href} className={styles.pillOutlineLight}>
            <span>{data.cta.label}</span>
            <ArrowRightIcon size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
