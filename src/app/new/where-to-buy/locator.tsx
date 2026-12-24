"use client";

import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import { useMemo, useState } from "react";
import type { CmsSiteLocale } from "@/lib/cms/types";
import {
  partnerCountries,
  partnerFilterGroups,
  type ChannelPartner,
} from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CrosshairIcon,
  MinusIcon,
  PlusIcon,
  SearchIcon,
} from "../components/icons";

const PAGE_SIZE = 5;

const ZH_OPTION_LABELS: Record<string, string> = {
  "All regions": "全部大区 / 国家",
  China: "中国区",
  "Southeast Asia": "东南亚",
  Europe: "欧洲",
  "Middle East": "中东",
  "North America": "北美",
  "Wireless Vibration & PHM": "无线温振与预测性维护",
  "HSM IEM-Cloud AI Platform": "HSM IEM-Cloud AI 诊断平台",
  "Flow & Level Instrumentation": "流量与液位仪表",
  "Pressure & Temperature": "压力与温度仪表",
  "Ex ia & Laser Methane": "本安防爆与激光甲烷",
  "HSM-WZ Ultra (4G CAT1)": "HSM-WZ 超高频系列（4G CAT1）",
  "HSMWZ-LR01 (LoRa 2km)": "HSMWZ-LR01（LoRa 2km）",
  "HSM-WZ Split (High-Vib)": "HSM-WZ 分体高振系列",
  "Headquarters R&D & Factory": "厦门总部研发与制造基地",
  "Pilot Site Survey & Commissioning": "现场试点勘测与调试交付",
  "Explosion-Proof System Integration": "防爆系统集成与合规交付",
  "Global Export & OEM Support": "全球出口与 OEM 定制支持",
};

function labelOpt(val: string, isZh: boolean): string {
  if (val === "HSM Process Suite (66 SKUs)") return isZh ? "海思迈工业过程仪表" : "HSM Process Suite";
  return isZh ? (ZH_OPTION_LABELS[val] ?? val) : val;
}

export function ChannelPartnerLocator({
  logo,
  partners: sourcePartners,
  locale = "en",
}: {
  logo: string;
  partners: readonly ChannelPartner[];
  locale?: CmsSiteLocale;
}) {
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";
  const [country, setCountry] = useState<string>("All regions");
  const [searchInput, setSearchInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [appliedCountry, setAppliedCountry] = useState<string>("All regions");
  const [locationHint, setLocationHint] = useState<string | null>(null);

  const [openAccordion, setOpenAccordion] = useState<Record<string, boolean>>({
    productType: true,
    productLine: false,
    expertise: false,
  });

  const [draftTypes, setDraftTypes] = useState<string[]>([]);
  const [draftLines, setDraftLines] = useState<string[]>([]);
  const [draftExpertises, setDraftExpertises] = useState<string[]>([]);

  const [appliedTypes, setAppliedTypes] = useState<string[]>([]);
  const [appliedLines, setAppliedLines] = useState<string[]>([]);
  const [appliedExpertises, setAppliedExpertises] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const hasDraftFilterChanges =
    JSON.stringify(draftTypes) !== JSON.stringify(appliedTypes) ||
    JSON.stringify(draftLines) !== JSON.stringify(appliedLines) ||
    JSON.stringify(draftExpertises) !== JSON.stringify(appliedExpertises);

  const filteredPartners = useMemo(() => {
    const q = appliedQuery.trim().toLowerCase();
    return sourcePartners.filter((p) => {
      if (appliedCountry !== "All regions") {
        const zhCountry = ZH_OPTION_LABELS[appliedCountry];
        if (p.country !== appliedCountry && p.country !== zhCountry) {
          return false;
        }
      }
      if (q) {
        const haystack = [
          p.name,
          p.city,
          p.country,
          ...p.addressLines,
          ...p.products,
          ...p.channelTypes,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (
        appliedTypes.length > 0 &&
        !p.products.some(
          (prod) =>
            appliedTypes.includes(prod) ||
            appliedTypes.some((t) => ZH_OPTION_LABELS[t] === prod),
        )
      ) {
        return false;
      }
      if (
        appliedLines.length > 0 &&
        !appliedLines.includes(p.productLine) &&
        !appliedLines.some((l) => ZH_OPTION_LABELS[l] === p.productLine)
      ) {
        return false;
      }
      if (
        appliedExpertises.length > 0 &&
        !p.channelTypes.some(
          (ct) =>
            appliedExpertises.includes(ct) ||
            appliedExpertises.some((ex) => ZH_OPTION_LABELS[ex] === ct),
        ) &&
        !appliedExpertises.includes(p.expertise) &&
        !appliedExpertises.some((ex) => ZH_OPTION_LABELS[ex] === p.expertise)
      ) {
        return false;
      }
      return true;
    });
  }, [
    appliedCountry,
    appliedExpertises,
    appliedLines,
    appliedQuery,
    appliedTypes,
    sourcePartners,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPartners.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredPartners.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  function toggleValue(list: string[], value: string, setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAppliedCountry(country);
    setAppliedQuery(searchInput);
    setPage(1);
  }

  function handleUseLocation() {
    const queryVal = isZh ? "厦门" : "Xiamen";
    setCountry("China");
    setSearchInput(queryVal);
    setAppliedCountry("China");
    setAppliedQuery(queryVal);
    setLocationHint(
      isZh
        ? "已筛选厦门服务网点"
        : translate(locale, "Showing service locations in Xiamen, China"),
    );
    setPage(1);
  }

  function handleApplyFilters() {
    setAppliedTypes(draftTypes);
    setAppliedLines(draftLines);
    setAppliedExpertises(draftExpertises);
    setPage(1);
  }

  function handleResetAll() {
    setCountry("All regions");
    setSearchInput("");
    setAppliedCountry("All regions");
    setAppliedQuery("");
    setDraftTypes([]);
    setDraftLines([]);
    setDraftExpertises([]);
    setAppliedTypes([]);
    setAppliedLines([]);
    setAppliedExpertises([]);
    setLocationHint(null);
    setPage(1);
  }

  return (
    <>
      <section className={subStyles.wtbTopSection}>
        <div className={styles.container}>
          <h1
            className={styles.displayH1}
            style={{
              fontSize: "clamp(34px, 4.4vw, 56px)",
              lineHeight: 1.06,
              color: "var(--nf-ink)",
            }}
          >
            {ui.wtbTitle}
          </h1>
          <p className={styles.sectionLead} style={{ marginTop: 18 }}>
            {ui.wtbLead}
          </p>

          <form onSubmit={handleSearchSubmit}>
            <div className={subStyles.wtbSearchForm}>
              <div className={subStyles.wtbField}>
                <label htmlFor="wtb-country" className={subStyles.wtbLabel}>
                  {ui.wtbCountryLabel}
                </label>
                <select
                  id="wtb-country"
                  className={subStyles.wtbSelect}
                  value={country}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCountry(next);
                    setAppliedCountry(next);
                    setPage(1);
                  }}
                >
                  {partnerCountries.map((c) => (
                    <option key={c} value={c}>
                      {translate(locale, labelOpt(c, isZh))}
                    </option>
                  ))}
                </select>
              </div>

              <div className={subStyles.wtbField}>
                <label htmlFor="wtb-search" className={subStyles.wtbLabel}>
                  {ui.wtbSearchLabel}
                </label>
                <div className={subStyles.wtbSearchInputWrap}>
                  <SearchIcon size={18} className={subStyles.wtbSearchIcon} />
                  <input
                    id="wtb-search"
                    type="search"
                    className={`${subStyles.wtbInput} ${subStyles.wtbSearchInput}`}
                    placeholder={ui.wtbSearchPlaceholder}
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className={subStyles.wtbLocationRow}>
              <button
                type="button"
                className={subStyles.wtbLocationBtn}
                onClick={handleUseLocation}
              >
                <span>{ui.wtbUseLocation}</span>
                <CrosshairIcon size={18} />
              </button>
              {locationHint && (
                <p style={{ fontSize: 13, color: "var(--nf-blue)" }}>{locationHint}</p>
              )}

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <button type="submit" className={styles.pillPrimary}>
                  <span>{ui.wtbFindCta}</span>
                </button>
                {(appliedCountry !== "All regions" ||
                  appliedQuery ||
                  appliedTypes.length > 0 ||
                  appliedLines.length > 0 ||
                  appliedExpertises.length > 0) && (
                  <button
                    type="button"
                    className={styles.pillOutlineSubtle}
                    onClick={handleResetAll}
                  >
                    <span>{`${ui.wtbShowAllPrefix} (${sourcePartners.length})`}</span>
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </section>

      <section className={subStyles.wtbBodySection}>
        <div className={styles.container}>
          <div className={subStyles.wtbGrid}>
            <aside aria-label={ui.wtbFiltersH2}>
              <h2 className={subStyles.wtbFilterHeading}>{ui.wtbFiltersH2}</h2>
              <p className={subStyles.wtbFilterSub}>{ui.wtbFiltersSub}</p>

              {/* Product Type */}
              <div className={subStyles.wtbAccordion}>
                <button
                  type="button"
                  className={subStyles.wtbAccordionBtn}
                  aria-expanded={openAccordion.productType}
                  onClick={() =>
                    setOpenAccordion((prev) => ({
                      ...prev,
                      productType: !prev.productType,
                    }))
                  }
                >
                  <span>{ui.wtbProductType}</span>
                  {openAccordion.productType ? (
                    <MinusIcon size={16} />
                  ) : (
                    <PlusIcon size={16} />
                  )}
                </button>
                {openAccordion.productType && (
                  <div className={subStyles.wtbAccordionOptions}>
                    {partnerFilterGroups.productTypes.map((opt) => (
                      <label key={opt} className={subStyles.wtbCheckLabel}>
                        <input
                          type="checkbox"
                          checked={draftTypes.includes(opt)}
                          onChange={() => toggleValue(draftTypes, opt, setDraftTypes)}
                        />
                        <span>{translate(locale, labelOpt(opt, isZh))}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Line */}
              <div className={subStyles.wtbAccordion}>
                <button
                  type="button"
                  className={subStyles.wtbAccordionBtn}
                  aria-expanded={openAccordion.productLine}
                  onClick={() =>
                    setOpenAccordion((prev) => ({
                      ...prev,
                      productLine: !prev.productLine,
                    }))
                  }
                >
                  <span>{ui.wtbProductLine}</span>
                  {openAccordion.productLine ? (
                    <MinusIcon size={16} />
                  ) : (
                    <PlusIcon size={16} />
                  )}
                </button>
                {openAccordion.productLine && (
                  <div className={subStyles.wtbAccordionOptions}>
                    {partnerFilterGroups.productLines.map((opt) => (
                      <label key={opt} className={subStyles.wtbCheckLabel}>
                        <input
                          type="checkbox"
                          checked={draftLines.includes(opt)}
                          onChange={() => toggleValue(draftLines, opt, setDraftLines)}
                        />
                        <span>{translate(locale, labelOpt(opt, isZh))}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Expertise */}
              <div className={subStyles.wtbAccordion}>
                <button
                  type="button"
                  className={subStyles.wtbAccordionBtn}
                  aria-expanded={openAccordion.expertise}
                  onClick={() =>
                    setOpenAccordion((prev) => ({
                      ...prev,
                      expertise: !prev.expertise,
                    }))
                  }
                >
                  <span>{ui.wtbExpertise}</span>
                  {openAccordion.expertise ? (
                    <MinusIcon size={16} />
                  ) : (
                    <PlusIcon size={16} />
                  )}
                </button>
                {openAccordion.expertise && (
                  <div className={subStyles.wtbAccordionOptions}>
                    {partnerFilterGroups.expertises.map((opt) => (
                      <label key={opt} className={subStyles.wtbCheckLabel}>
                        <input
                          type="checkbox"
                          checked={draftExpertises.includes(opt)}
                          onChange={() =>
                            toggleValue(draftExpertises, opt, setDraftExpertises)
                          }
                        />
                        <span>{translate(locale, labelOpt(opt, isZh))}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className={subStyles.wtbFilterActions}>
                <button
                  type="button"
                  className={styles.pillPrimary}
                  style={{
                    opacity: hasDraftFilterChanges ? 1 : 0.45,
                  }}
                  onClick={handleApplyFilters}
                >
                  <span>{ui.wtbApply}</span>
                </button>
                {(draftTypes.length > 0 ||
                  draftLines.length > 0 ||
                  draftExpertises.length > 0) && (
                  <button
                    type="button"
                    style={{ fontSize: 13, fontWeight: 500, color: "var(--nf-blue)" }}
                    onClick={() => {
                      setDraftTypes([]);
                      setDraftLines([]);
                      setDraftExpertises([]);
                      setAppliedTypes([]);
                      setAppliedLines([]);
                      setAppliedExpertises([]);
                      setPage(1);
                    }}
                  >
                    {ui.wtbClear}
                  </button>
                )}
              </div>
            </aside>

            <div>
              <p className={subStyles.wtbResultCount}>
                {`${ui.wtbResultCountPrefix}${filteredPartners.length}`}
              </p>

              {pageItems.length === 0 ? (
                <div
                  style={{
                    borderTop: "1px solid var(--nf-ink)",
                    padding: "40px 0",
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                    alignItems: "flex-start",
                  }}
                >
                  <p className={styles.sectionLead} style={{ marginTop: 0 }}>
                    {ui.wtbNoMatch}
                  </p>
                  <button
                    type="button"
                    className={styles.pillOutlineLight}
                    onClick={handleResetAll}
                  >
                    <span>{ui.wtbResetFilters}</span>
                  </button>
                </div>
              ) : (
                pageItems.map((partner) => (
                  <article key={partner.id} className={subStyles.partnerRow}>
                    <div>
                      <Link
                        href="/new/contact"
                        className={subStyles.partnerNameLink}
                      >
                        <span>{partner.name}</span>
                        <ArrowRightIcon size={20} />
                      </Link>

                      <div className={subStyles.partnerCols}>
                        <div>
                          <h3 className={subStyles.partnerSubTitle}>{ui.wtbAddress}</h3>
                          {partner.addressLines.map((line) => (
                            <p key={line} className={subStyles.partnerText}>
                              {line}
                            </p>
                          ))}
                        </div>

                        <div>
                          <h3 className={subStyles.partnerSubTitle}>{ui.wtbProducts}</h3>
                          <ul className={subStyles.partnerBullets}>
                            {partner.products.map((prod) => (
                              <li key={prod}>{translate(locale, labelOpt(prod, isZh))}</li>
                            ))}
                          </ul>

                          <h3 className={subStyles.partnerSubTitle}>{ui.wtbChannelType}</h3>
                          <ul className={subStyles.partnerBullets} style={{ marginBottom: 0 }}>
                            {partner.channelTypes.map((ct) => (
                              <li key={ct}>{translate(locale, labelOpt(ct, isZh))}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {partner.valueProvider && (
                      <img
                        src={logo}
                        alt={isZh ? "海思迈原厂授权服务网点" : translate(locale, "Authorized service location")}
                        className={subStyles.vppBadgeImg}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                    )}
                  </article>
                ))
              )}

              {totalPages > 1 && (
                <nav className={subStyles.paginationBar} aria-label="Pagination">
                  <button
                    type="button"
                    className={subStyles.pageBtn}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeftIcon size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`${subStyles.pageBtn} ${
                        num === safePage ? subStyles.pageBtnActive : ""
                      }`}
                      aria-current={num === safePage ? "page" : undefined}
                      onClick={() => setPage(num)}
                    >
                      {num}
                    </button>
                  ))}

                  <button
                    type="button"
                    className={subStyles.pageBtn}
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <ChevronRightIcon size={16} />
                  </button>
                </nav>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
