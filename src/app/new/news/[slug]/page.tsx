import { getPublication } from "@/lib/cms/publication";
import { phoneHref } from "@/lib/cms/site-settings";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getPublishedPressRelease,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../../new-fresh.module.css";
import subStyles from "../../subpages.module.css";
import { ArrowLeftIcon, DownloadIcon } from "../../components/icons";
import { NewFreshShell } from "../../components/page-shell";
import { ShareArticleButton } from "../../components/share-button";

export const dynamic = "force-dynamic";

export default async function PressReleaseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const locale = await resolveNewFreshLocale(sp.lang);
  const { contact } = await getPublication(locale);
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";
  const pr = await getPublishedPressRelease(slug, locale);
  if (!pr) notFound();

  return (
    <NewFreshShell
      breadcrumbs={[
        { label: ui.home, href: "/new" },
        { label: ui.newsMedia, href: "/new/media" },
        { label: pr.title },
      ]}
    >
      {/* Panoramic Top Banner */}
      <div className={subStyles.prPanorama}>
        {pr.graphicLines ? (
          <div
            className={styles.newsBlueGraphic}
            role="img"
            aria-label={pr.imageAlt}
          >
            {pr.graphicLines.map((line) => (
              <span key={line} className={styles.newsBlueGraphicLine}>
                {line}
              </span>
            ))}
          </div>
        ) : (
          <img
            src={pr.imageSrc}
            alt={pr.imageAlt}
            referrerPolicy="no-referrer"
          />
        )}
      </div>

      {/* 2-Column Editorial Press Release Body */}
      <article className={subStyles.prBodySection}>
        <div className={styles.container}>
          <div className={subStyles.prGrid}>
            <aside className={subStyles.prShareRail}>
              <p className={subStyles.shareTitle}>{ui.shareArticle}</p>
              <ShareArticleButton locale={locale} />
              <div style={{ marginTop: 32 }}>
                <Link
                  href="/new/media"
                  className={styles.pillOutlineSubtle}
                >
                  <ArrowLeftIcon size={16} />
                  <span>{ui.allPressReleases}</span>
                </Link>
              </div>
            </aside>

            <div>
              <h1 className={subStyles.articleH1} style={{ marginTop: 0 }}>
                {pr.title}
              </h1>

              <div className={subStyles.articleByline}>
                <strong>{pr.categoryLabel}</strong>
                <span>·</span>
                <time dateTime={pr.dateIso}>{pr.dateIso}</time>
                <span>·</span>
                <span>{pr.location}</span>
              </div>

              <ul className={subStyles.prHighlightsList}>
                {pr.highlights.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>

              <div
                style={{
                  marginTop: 32,
                  display: "flex",
                  flexDirection: "column",
                  gap: 20,
                }}
              >
                {pr.paragraphs.map((p) => (
                  <p key={p} className={subStyles.articleParagraph}>
                    {p}
                  </p>
                ))}
              </div>

              {/* Rounded Gray DOWNLOADS List */}
              {pr.downloads.length > 0 && <div className={subStyles.prDownloadsBox}>
                <h2 className={styles.sectionH2} style={{ fontSize: 20, marginBottom: 6 }}>
                  {ui.downloadsH2}
                </h2>
                {pr.downloads.map((doc) => (
                  <a download
                    key={doc.href}
                    href={doc.href}
                    className={subStyles.prDownloadItem}
                  >
                    <span>
                      {doc.label} <span style={{ color: "var(--nf-gray-600)" }}>({doc.size})</span>
                    </span>
                    <DownloadIcon size={18} />
                  </a>
                ))}
              </div>}

              {/* 2-Column Top-Bordered Sales & Xiamen HQ Contacts */}
              <div className={subStyles.prContactsGrid}>
                <div className={subStyles.prContactCol}>
                  <h3 className={subStyles.prContactTitle}>{ui.mediaRelationsTitle}</h3>
                  <p>
                    {isZh ? contact.primaryNameZh : contact.primaryName}:{" "}
                    <a
                      href={phoneHref(contact.primaryPhone)}
                      className={subStyles.contactInfoLink}
                    >
                      {contact.primaryPhone}
                    </a>
                  </p>
                  <p>
                    {isZh ? contact.secondaryNameZh : contact.secondaryName}:{" "}
                    <a
                      href={phoneHref(contact.secondaryPhone)}
                      className={subStyles.contactInfoLink}
                    >
                      {contact.secondaryPhone}
                    </a>
                  </p>
                  <p>
                    {ui.emailLabel}:{" "}
                    <a
                      href={`mailto:${contact.email}`}
                      className={subStyles.contactInfoLink}
                    >
                      {contact.email}
                    </a>
                  </p>
                </div>

                <div className={subStyles.prContactCol}>
                  <h3 className={subStyles.prContactTitle}>{ui.corporateOfficeTitle}</h3>
                  <p>{isZh ? contact.legalNameZh : contact.legalName}</p>
                  <p>{isZh ? contact.addressZh : contact.addressEn}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </NewFreshShell>
  );
}
