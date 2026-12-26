import type { Locale } from '@/lib/i18n/shared';
import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import type { FooterData } from "@/lib/new-fresh/schema";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { ChevronRightIcon, SocialIcon } from "./icons";
import { Reveal } from "./reveal";

export interface BreadcrumbItem {
  readonly label: string;
  readonly href?: string;
}

export function NewFreshFooter({
  locale = 'en',
  data,
  breadcrumbs,
}: {
  locale?: Locale;
  data: FooterData;
  breadcrumbs?: readonly BreadcrumbItem[];
}) {
  return (
    <footer className={styles.footer}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className={subStyles.footerBreadcrumbBar}>
          <div className={styles.container}>
            <nav aria-label={translate(locale, "Breadcrumb")}>
              <ol className={subStyles.footerBreadcrumbList}>
                {breadcrumbs.map((crumb, index) => {
                  const isLast = index === breadcrumbs.length - 1;
                  return (
                    <li key={`${crumb.label}-${index}`} className={subStyles.footerBreadcrumbItem}>
                      {index > 0 && (
                        <ChevronRightIcon size={14} className={subStyles.footerBreadcrumbSep} />
                      )}
                      {crumb.href && !isLast ? (
                        <Link href={crumb.href} className={subStyles.footerBreadcrumbLink}>
                          {crumb.label}
                        </Link>
                      ) : (
                        <span aria-current={isLast ? "page" : undefined}>
                          {crumb.label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>
        </div>
      )}

      <div className={styles.container}>
        <div className={styles.footerColumns}>
          {data.columns.map((col) => (
            <div key={col.title}>
              <h2 className={styles.footerColTitle}>{col.title}</h2>
              <ul className={styles.footerLinkList}>
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className={styles.footerLink}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <Reveal>
          <p className={styles.footerSlogan} aria-label={data.sloganLines.join(" ")}>
            <span>{data.sloganLines[0]}</span>
            <span>{data.sloganLines[1]}</span>
          </p>
        </Reveal>

        <div className={styles.footerBottom}>
          <div className={styles.footerLegalGroup}>
            <span>{data.copyright}</span>
            {data.legalLinks.map((link) => (
              <Link key={link.label} href={link.href} className={styles.footerLegalLink}>
                {link.label}
              </Link>
            ))}
          </div>

          <div className={styles.footerSocials}>
            {data.socials.filter(item => /^https?:\/\//.test(item.href)).map((item) => (
              <a
                key={item.id}
                href={item.href}
                aria-label={item.label}
                className={styles.socialCircle}
              >
                <SocialIcon id={item.id} size={16} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
