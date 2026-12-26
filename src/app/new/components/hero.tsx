"use client";

import type { Locale } from '@/lib/i18n/shared';
import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { HeroPromoBlock } from "@/lib/new-fresh/schema";
import styles from "../new-fresh.module.css";
import { ArrowRightIcon, PauseIcon, PlayIcon } from "./icons";

export function NewFreshHero({ data, locale = 'en' }: { locale?: Locale; data: HeroPromoBlock }) {
  const legacyCta = data.cta.href === '/new/engineered-to-outrun' &&
    ["Explore our capability", translate(locale, "Explore our capability")].includes(data.cta.label);
  const cta = legacyCta || !data.cta.href
    ? { href: '/new/products', label: translate(locale, 'Browse products') }
    : data.cta;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.pause();
      setIsPlaying(false);
      return;
    }
    const playPromise = video.play();
    if (playPromise) {
      playPromise.catch(() => {
        setIsPlaying(false);
      });
    }
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }

  return (
    <section className={styles.hero} aria-label={translate(locale, "Featured spotlight")}>
      <video
        ref={videoRef}
        className={styles.heroVideo}
        autoPlay
        muted
        loop
        playsInline
        poster={data.posterSrc}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      >
        <source src={data.videoSrc} type="video/mp4" />
      </video>

      <div className={styles.heroScrim} />

      <div className={styles.heroContentWrap}>
        <div className={styles.heroCopy}>
          <div className={styles.heroEyebrowDash} aria-hidden="true" />
          <p className={styles.heroEyebrow}>{data.eyebrow}</p>
          <h1 className={`${styles.displayH1} ${styles.heroTitle}`}>
            {data.headline}
          </h1>
          <p className={styles.heroSubtitle}>{data.subtitle}</p>
          <div className={styles.heroActions}>
            <Link href={cta.href === '/new/products' ? '/new/products?lang=' + locale : cta.href} className={styles.pillPrimary}>
              <span>{cta.label}</span>
              <ArrowRightIcon size={18} />
            </Link>
          </div>
        </div>
      </div>

      <button
        type="button"
        className={styles.heroPlayToggle}
        onClick={togglePlayback}
        aria-label={translate(locale, isPlaying ? "Pause background video" : "Play background video")}
        aria-pressed={!isPlaying}
      >
        {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
      </button>
    </section>
  );
}
