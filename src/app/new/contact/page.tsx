import { currentModel } from '@/lib/catalogue/range';
import { translate } from '@/lib/new-fresh/translate';
import { getPublication } from "@/lib/cms/publication";
import { phoneHref } from "@/lib/cms/site-settings";
import Link from "next/link";
import { selectionSchema } from "@/lib/contact-schema";
import { inquiryModels, resolveSubject } from "@/lib/inquiries/subject";
import { resolveNewFreshLocale } from "@/lib/cms/loader";
import { certification } from "@/lib/new-fresh/subpages-data";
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
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const locale = await resolveNewFreshLocale(typeof sp.lang === "string" ? sp.lang : undefined);
  const { contact, brand } = await getPublication(locale);
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";
  const language = locale;
  const kind = sp.model ? "model" : sp.series ? "series" : sp.industry ? "industry" : null;
  const parsed = kind && selectionSchema.safeParse({ kind, key: sp[kind] });
  const selection = parsed?.success ? parsed.data : null;
  const [models, subject] = await Promise.all([
    inquiryModels(language).catch(() => []),
    selection && selection.kind !== "model" ? resolveSubject(selection, language).catch(() => null) : null,
  ]);
  const options = subject ? [subject, ...models] : models;
  const selected = selection && options.find(item => item.kind === selection.kind && item.key.toLowerCase() === currentModel(selection.key).toLowerCase());
  const comparisonKeys = (Array.isArray(sp.compare) ? sp.compare : typeof sp.compare === "string" ? [sp.compare] : []).slice(0, 3);
  const compared = selected?.kind === "model" ? models.filter(item => item.category === selected.category && item.key !== selected.key && comparisonKeys.some(key => currentModel(key).toLowerCase() === item.key.toLowerCase())) : [];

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
            {isZh ? ui.contactHeroTitle : brand === 'HSM Sensors' ? translate(locale, 'CONTACT HSM SENSORS') : translate(locale, 'CONTACT') + ' ' + brand}
          </h1>
          <p className={styles.sectionLead}>{ui.contactHeroSub}</p>

          <div className={subStyles.contactPageGrid}>
            <ModernContactForm
              key={JSON.stringify([kind, selected?.key, sp.intent, compared.map(item => item.key)])}
              locale={locale}
              options={options}
              initialSelection={selected ? `${selected.kind}:${selected.key}` : ""}
              unavailable={(!!kind && !selected) || compared.length < new Set(comparisonKeys.map(key => key.toLowerCase())).size}
              initialComparison={compared}
              intent={typeof sp.intent === "string" ? sp.intent : undefined}
              emailAddress={contact.email}
            />

            <aside className={subStyles.contactSidebar}>
              <div className={subStyles.contactInfoBlock}>
                <h2 className={subStyles.contactInfoTitle}>
                  {ui.mediaRelationsTitle}
                </h2>
                <p className={subStyles.contactInfoLine}>
                  {isZh ? contact.primaryNameZh : contact.primaryName}:{" "}
                  <a
                    href={phoneHref(contact.primaryPhone)}
                    className={subStyles.contactInfoLink}
                  >
                    {contact.primaryPhone}
                  </a>
                </p>
                <p className={subStyles.contactInfoLine}>
                  {isZh ? contact.secondaryNameZh : contact.secondaryName}:{" "}
                  <a
                    href={phoneHref(contact.secondaryPhone)}
                    className={subStyles.contactInfoLink}
                  >
                    {contact.secondaryPhone}
                  </a>
                </p>
                <p className={subStyles.contactInfoLine}>
                  {ui.emailLabel}:{" "}
                  <a
                    href={`mailto:${contact.email}`}
                    className={subStyles.contactInfoLink}
                  >
                    {contact.email}
                  </a>
                </p>
                <p className={subStyles.contactInfoLine}>
                  {isZh ? "服务时间：" : translate(locale, "Hours: ")}
                  {isZh ? contact.hoursZh : translate(locale, contact.hoursEn)}
                </p>
              </div>

              <div className={subStyles.contactInfoBlock}>
                <h2 className={subStyles.contactInfoTitle}>
                  {ui.corporateOfficeTitle}
                </h2>
                <p className={subStyles.contactInfoLine}>
                  {isZh ? contact.legalNameZh : contact.legalName}
                </p>
                <p className={subStyles.contactInfoLine}>
                  {isZh ? contact.addressZh : translate(locale, contact.addressEn)}
                </p>
                <p className={subStyles.contactInfoLine}>
                  {isZh
                    ? `CQC 防爆证号：${certification.certCode}（${certification.exMarking}）`
                    : translate(locale, "CQC Cert: {0} ({1})", certification.certCode, certification.exMarking)}
                </p>
              </div>

              <div className={subStyles.contactInfoBlock}>
                <h2 className={subStyles.contactInfoTitle}>
                  {isZh ? "寻找全国区域服务网点？" : translate(locale, "Looking for regional engineering support?")}
                </h2>
                <p className={subStyles.contactInfoLine}>
                  {isZh
                    ? "查看海思迈厦门研发中心及全国六大工业区现场勘测与海外出口服务网点。"
                    : translate(locale, "Locate our Xiamen headquarters, regional field-commissioning hubs across China, and export support desks.")}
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
