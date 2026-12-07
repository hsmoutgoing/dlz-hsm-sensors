import Link from "next/link";
import { resolveNewFreshLocale } from "@/lib/cms/loader";
import { HSM_NEW_CONTACT } from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { ArrowRightIcon } from "../components/icons";
import { NewFreshShell } from "../components/page-shell";
import { ModernContactForm } from "./contact-form";

export const dynamic = "force-dynamic";

export default async function NewFreshContactPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const locale = await resolveNewFreshLocale(sp.lang);
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";

  return (
    <NewFreshShell
      breadcrumbs={[
        { label: ui.home, href: "/new" },
        { label: ui.contact },
      ]}
    >
      <section className={subStyles.contactPageSection}>
        <div className={styles.container}>
          <div className={subStyles.articleEyebrowDash} aria-hidden="true" />
          <p className={subStyles.articleCategory}>{ui.contactHeroEyebrow}</p>
          <h1
            className={styles.displayH1}
            style={{
              marginTop: 14,
              fontSize: "clamp(34px, 4.4vw, 56px)",
              lineHeight: 1.06,
              color: "var(--nf-ink)",
            }}
          >
            {ui.contactHeroTitle}
          </h1>
          <p className={styles.sectionLead}>{ui.contactHeroSub}</p>

          <div className={subStyles.contactPageGrid}>
            <ModernContactForm locale={locale} />

            <aside className={subStyles.contactSidebar}>
              <div className={subStyles.contactInfoBlock}>
                <h2 className={subStyles.contactInfoTitle}>
                  {ui.mediaRelationsTitle}
                </h2>
                <p className={subStyles.contactInfoLine}>
                  {ui.phoneLabel}:{" "}
                  <a
                    href={HSM_NEW_CONTACT.primaryContact.phoneHref}
                    className={subStyles.contactInfoLink}
                  >
                    {HSM_NEW_CONTACT.primaryContact.phone}
                  </a>
                </p>
                <p className={subStyles.contactInfoLine}>
                  {ui.secondaryPhoneLabel}:{" "}
                  <a
                    href={HSM_NEW_CONTACT.secondaryContact.phoneHref}
                    className={subStyles.contactInfoLink}
                  >
                    {HSM_NEW_CONTACT.secondaryContact.phone}
                  </a>
                </p>
                <p className={subStyles.contactInfoLine}>
                  {ui.emailLabel}:{" "}
                  <a
                    href={`mailto:${HSM_NEW_CONTACT.email}`}
                    className={subStyles.contactInfoLink}
                  >
                    {HSM_NEW_CONTACT.email}
                  </a>
                </p>
                <p className={subStyles.contactInfoLine}>
                  {isZh ? "服务时间：" : "Hours: "}
                  {isZh ? HSM_NEW_CONTACT.hoursZh : HSM_NEW_CONTACT.hoursEn}
                </p>
              </div>

              <div className={subStyles.contactInfoBlock}>
                <h2 className={subStyles.contactInfoTitle}>
                  {ui.corporateOfficeTitle}
                </h2>
                <p className={subStyles.contactInfoLine}>
                  {isZh ? HSM_NEW_CONTACT.legalNameZh : HSM_NEW_CONTACT.legalName}
                </p>
                <p className={subStyles.contactInfoLine}>
                  {isZh ? HSM_NEW_CONTACT.addressZh : HSM_NEW_CONTACT.addressEn}
                </p>
                <p className={subStyles.contactInfoLine}>
                  {isZh
                    ? `CQC 防爆证号：${HSM_NEW_CONTACT.certCode}（${HSM_NEW_CONTACT.exMarking}）`
                    : `CQC Cert: ${HSM_NEW_CONTACT.certCode} (${HSM_NEW_CONTACT.exMarking})`}
                </p>
              </div>

              <div className={subStyles.contactInfoBlock}>
                <h2 className={subStyles.contactInfoTitle}>
                  {isZh ? "寻找全国区域服务网点？" : "Looking for regional engineering support?"}
                </h2>
                <p className={subStyles.contactInfoLine}>
                  {isZh
                    ? "查看海思迈厦门研发中心及全国六大工业区现场勘测与海外出口服务网点。"
                    : "Locate our Xiamen headquarters, regional field-commissioning hubs across China, and export support desks."}
                </p>
                <div style={{ marginTop: 16 }}>
                  <Link href="/new/where-to-buy" className={styles.pillOutlineLight}>
                    <span>{ui.findPartnerCta}</span>
                    <ArrowRightIcon size={18} />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </NewFreshShell>
  );
}
