import Link from "next/link";
import type { ContactCardsBlock } from "@/lib/new-fresh/schema";
import styles from "../new-fresh.module.css";
import { ArrowRightIcon } from "./icons";
import { Reveal } from "./reveal";

function contactHref(href: string, industry?: string) {
  if (!industry || href.split("?")[0] !== "/new/contact") return href;
  const params = new URLSearchParams(href.split("?")[1]);
  params.set("industry", industry);
  return "/new/contact?" + params.toString();
}

export function ContactCards({ data, industry }: { data: ContactCardsBlock; industry?: string }) {
  return (
    <section className={styles.contactSection} aria-labelledby="nf-contact-h2">
      <div className={styles.container}>
        <Reveal>
          <h2 id="nf-contact-h2" className={styles.sectionH2}>
            {data.heading}
          </h2>
        </Reveal>

        <div className={styles.contactGrid}>
          {data.items.map((item) => (
            <article key={item.id} className={styles.contactCard}>
              <div className={styles.contactMedia}>
                <img
                  src={item.imageSrc}
                  alt={item.imageAlt}
                  className={styles.contactImg}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
              </div>
              <h3 className={styles.contactTitle}>{item.title}</h3>
              <div className={styles.contactCtaWrap}>
                <Link href={contactHref(item.cta.href, industry)} className={styles.pillOutlineLight}>
                  <span>{item.cta.label}</span>
                  <ArrowRightIcon size={18} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
