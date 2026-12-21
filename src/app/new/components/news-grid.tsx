import Link from "next/link";
import type { NewsGridBlock } from "@/lib/new-fresh/schema";
import styles from "../new-fresh.module.css";
import { ArrowRightIcon } from "./icons";
import { Reveal } from "./reveal";

export function NewsGrid({ data }: { data: NewsGridBlock }) {
  if (!data.items.length) return null;
  return (
    <section className={styles.newsSection} aria-labelledby="nf-news-h2">
      <div className={styles.container}>
        <Reveal>
          <h2 id="nf-news-h2" className={styles.sectionH2}>
            {data.heading}
          </h2>
        </Reveal>

        <div className={styles.newsGrid}>
          {data.items.map((item) => (
            <Link key={item.id} href={item.href} className={styles.newsCard}>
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
              <p className={styles.newsCategory}>{item.category}</p>
              <h3 className={styles.newsTitle}>{item.title}</h3>
              <time className={styles.newsDate} dateTime={item.dateIso}>
                {item.dateIso}
              </time>
            </Link>
          ))}
        </div>

        <div className={styles.newsFooterCta}>
          <Link href={data.cta.href} className={styles.pillOutlineSubtle}>
            <span>{data.cta.label}</span>
            <ArrowRightIcon size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
