"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslations } from "@/lib/i18n/client";
import { MediaFrame } from "@/components/media-frame";

export type HomeHeroSlide = {
  title: string; second: string; description: string; image: string; alt: string; href: string;
  backdrop?: string; cta?: string;
};

export function HomeHero({ slides }: { slides: readonly HomeHeroSlide[] }) {
  const t = useTranslations();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing || slides.length < 2) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [playing, slides.length]);

  const slide = slides[active % slides.length];
  const sizes = "(max-width: 767px) 100vw, 40vw";
  return (
    <section className={`p0-hero${slide.backdrop ? " p0-hero-feature" : ""}`} aria-roledescription={t("carousel")} aria-label={t("Industrial sensors,")}>
      <div className="p0-hero-copy">
        <div className="p0-hero-content">
          <h1>{t(slide.title)} <span>{t(slide.second)}</span></h1>
          <p>{t(slide.description)}</p>
          <div className="p0-hero-actions">
            <Link href={slide.href}>{t(slide.cta ?? "Browse the catalogue")}</Link>
            <Link href="/contact?intent=quote">{t("Request a quote")}</Link>
          </div>
        </div>
        {slides.length > 1 && <div className="p0-carousel-controls" aria-label={t("Carousel controls")}>
          {slides.map((item, index) => (
            <button key={item.image} type="button" className={index === active ? "is-active" : ""} aria-label={`${index + 1} / ${slides.length}: ${t(item.title)}`} aria-current={index === active ? "true" : undefined} onClick={() => setActive(index)}><span /></button>
          ))}
          <button type="button" className="p0-play" aria-label={t(playing ? "Pause slideshow" : "Play slideshow")} onClick={() => setPlaying(!playing)}>{playing ? <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h3v10H4zm5 0h3v10H9z" fill="currentColor" /></svg> : <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10l8-5z" fill="currentColor" /></svg>}</button>
        </div>}
      </div>
      {slide.backdrop ? <div className="p0-hero-image p0-hero-composite">
        <Image src={slide.backdrop} alt="" fill preload sizes={sizes} className="p0-hero-backdrop" />
        <Image src={slide.image} alt={t(slide.alt)} fill preload unoptimized className="p0-hero-cutout" />
      </div> : <MediaFrame preserveFraming className="p0-hero-image" src={slide.image} alt={t(slide.alt)} priority={active === 0} sizes={sizes} />}
    </section>
  );
}
