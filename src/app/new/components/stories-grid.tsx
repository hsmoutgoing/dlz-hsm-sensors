import Link from "next/link";
import type { StoriesGridBlock } from "@/lib/new-fresh/schema";
import styles from "../new-fresh.module.css";
import { ArrowRightIcon } from "./icons";
import { Reveal } from "./reveal";

export function StoriesGrid({ data }: { data: StoriesGridBlock }) {
  return (
    <section className={styles.storiesSection} aria-labelledby="nf-stories-h2">
      <div className={styles.container}>
        <Reveal>
          <h2 id="nf-stories-h2" className={styles.sectionH2}>
            {data.heading}
          </h2>
        </Reveal>

        <div className={styles.storiesCtaWrap}>
          <Link href={data.cta.href} className={styles.pillOutlineLight}>
            <span>{data.cta.label}</span>
            <ArrowRightIcon size={18} />
          </Link>
        </div>

        <div className={styles.storiesGrid}>
          {/* Left Featured 4:3 Editorial Card */}
          <Link href={data.featured.href} className={styles.storyFeatured}>
            <div className={`${styles.storyMediaWrap} ${styles.storyMedia4x3}`}>
              <img
                src={data.featured.imageSrc}
                alt={data.featured.imageAlt}
                className={styles.storyImg}
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
            <div className={styles.storyFeaturedBody}>
              <p className={styles.storyMeta}>
                {data.featured.kind} | {data.featured.dateLabel}
              </p>
              <h3 className={styles.cardH3}>{data.featured.title}</h3>
              <p className={styles.storyExcerpt}>{data.featured.excerpt}</p>
            </div>
          </Link>

          {/* Right Stacked 1:1 Horizontal Cards */}
          <div className={styles.storySecondaryStack}>
            {data.secondary.map((story) => (
              <Link
                key={story.id}
                href={story.href}
                className={styles.storySecondaryCard}
              >
                <div className={`${styles.storyMediaWrap} ${styles.storyMedia1x1}`}>
                  <img
                    src={story.imageSrc}
                    alt={story.imageAlt}
                    className={styles.storyImg}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                </div>
                <div className={styles.storySecondaryBody}>
                  <p className={styles.storyMeta}>
                    {story.kind} | {story.dateLabel}
                  </p>
                  <h3 className={styles.storySecondaryTitle}>{story.title}</h3>
                  <p className={styles.storyExcerpt}>{story.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
