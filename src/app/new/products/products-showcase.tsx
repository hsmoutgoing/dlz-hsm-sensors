"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CmsLinkedCatalogueModel, CmsSiteLocale } from "@/lib/cms/types";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { ArrowRightIcon, CloseIcon, ExternalLinkIcon, SearchIcon } from "../components/icons";

const CATEGORY_ORDER = [
  "all",
  "flow",
  "level",
  "pressure",
  "temperature",
  "gas",
  "analytical",
  "displacement",
  "ultrasonic",
  "iot",
  "motion",
] as const;

const CATEGORY_LABELS: Record<string, { en: string; zh: string }> = {
  all: { en: "All Sensors", zh: "全部产品" },
  flow: { en: "Flow", zh: "流量传感" },
  level: { en: "Level", zh: "液位物位" },
  pressure: { en: "Pressure", zh: "压力变送" },
  temperature: { en: "Temperature", zh: "温度测控" },
  gas: { en: "Gas & Laser", zh: "气体与激光安全" },
  analytical: { en: "Water Analysis", zh: "水质分析" },
  displacement: { en: "Displacement", zh: "位移测量" },
  ultrasonic: { en: "Ultrasonic", zh: "超声波" },
  iot: { en: "Industrial IoT", zh: "工业物联网" },
  motion: { en: "Motion & Power", zh: "运动与电能" },
};

export function ProductsCatalogueShowcase({
  models,
  locale = "en",
}: {
  models: readonly CmsLinkedCatalogueModel[];
  locale?: CmsSiteLocale;
}) {
  const isZh = locale === "zh";
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedSku, setSelectedSku] = useState<CmsLinkedCatalogueModel | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: models.length };
    for (const m of models) {
      map[m.category] = (map[m.category] ?? 0) + 1;
    }
    return map;
  }, [models]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models.filter((m) => {
      if (activeCategory !== "all" && m.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const hay = [
        m.model,
        m.name,
        m.summary,
        m.category,
        CATEGORY_LABELS[m.category]?.zh ?? "",
        CATEGORY_LABELS[m.category]?.en ?? "",
        ...m.specGroups.flatMap((g) => g.rows.map((r) => `${r.label} ${r.value}`)),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [activeCategory, models, query]);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!selectedSku || !dialog) return;
    // The browser top layer escapes the route animation's transformed containing block.
    const trigger = triggerRef.current;
    const previous = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
      trigger?.focus({ preventScroll: true });
    };
  }, [selectedSku]);

  const catLabel = (key: string) =>
    (isZh ? CATEGORY_LABELS[key]?.zh : CATEGORY_LABELS[key]?.en) ?? key;

  return (
    <section
      id="catalogue-66"
      className={subStyles.catalogueSection}
      aria-labelledby="nf-products-catalogue-h2"
    >
      <div className={styles.container}>
        <p className={styles.storyMeta}>
          {isZh ? `${models.length}-SKU 实时同步产品库` : `LIVE ${models.length}-SKU INDUSTRIAL SENSOR CATALOGUE`}
        </p>
        <h2
          id="nf-products-catalogue-h2"
          className={styles.sectionH2}
          style={{ marginTop: 10 }}
        >
          {isZh ? "工业过程传感与自动化产品全系陈列" : "COMPLETE INDUSTRIAL PROCESS SENSOR PORTFOLIO"}
        </h2>
        <p className={styles.sectionLead}>
          {isZh
            ? "覆盖流量、液位、压力、温度、气体安全、水质分析、位移、超声波、工业物联网与运动控制十大门类，点击任意产品卡片即可查看核心技术参数或预约原厂选型报价。"
            : `Browse all ${models.length} factory-direct instruments across flow, level, pressure, temperature, gas safety, water analysis, displacement, ultrasonic, IIoT, and motion sensing. Click any model card to inspect technical specifications.`}
        </p>

        <div className={subStyles.catalogueToolbar}>
          <div className={subStyles.catalogueTopRow}>
            <div className={subStyles.catalogueSearchWrap}>
              <SearchIcon size={18} className={subStyles.wtbSearchIcon} />
              <input
                type="search"
                className={`${subStyles.wtbInput} ${subStyles.wtbSearchInput}`}
                placeholder={
                  isZh
                    ? "按型号或关键词检索（如 HSM10 / HWS10 / PDD / 激光甲烷）..."
                    : "Search by model or parameter (e.g. HSM10, HWS10, PDD, laser methane)..."
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <span className={subStyles.catalogueCountText}>
              {isZh
                ? `当前展示 ${filtered.length} / ${models.length} 款在售产品`
                : `Showing ${filtered.length} of ${models.length} industrial models`}
            </span>
          </div>

          <div
            className={subStyles.cataloguePills}
            role="tablist"
            aria-label={isZh ? "产品分类筛选" : "Filter products by category"}
          >
            {CATEGORY_ORDER.filter((k) => k === "all" || (counts[k] ?? 0) > 0).map(
              (cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`${subStyles.cataloguePill} ${
                      active ? subStyles.cataloguePillActive : ""
                    }`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    <span>{catLabel(cat)}</span>
                    <span style={{ opacity: 0.78 }}>({counts[cat] ?? 0})</span>
                  </button>
                );
              },
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: "48px 0", textAlign: "center" }}>
            <p className={styles.sectionLead} style={{ marginInline: "auto" }}>
              {isZh
                ? "未找到匹配的传感器型号，请尝试其他关键词或重置分类筛选。"
                : "No sensor models matched your search. Try another keyword or reset the category filter."}
            </p>
            <button
              type="button"
              className={styles.pillOutlineLight}
              style={{ marginTop: 16 }}
              onClick={() => {
                setActiveCategory("all");
                setQuery("");
              }}
            >
              <span>{isZh ? `显示全部 ${models.length} 款产品` : `Show all ${models.length} models`}</span>
            </button>
          </div>
        ) : (
          <div className={subStyles.catalogueGrid}>
            {filtered.map((sku, idx) => (
              <button
                key={sku.sku}
                type="button"
                className={subStyles.skuCard}
                aria-haspopup="dialog"
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  setSelectedSku(sku);
                }}
              >
                <div className={subStyles.skuCardStage}>
                  <img
                    src={sku.image}
                    alt={sku.name}
                    loading={idx < 12 ? "eager" : "lazy"}
                    decoding="async"
                  />
                </div>
                <div className={subStyles.skuCardBody}>
                  <div className={subStyles.skuModelRow}>
                    <span className={subStyles.skuModelCode}>{sku.model}</span>
                    <span className={subStyles.skuCatTag}>
                      {catLabel(sku.category)}
                    </span>
                  </div>
                  <h3 className={subStyles.skuCardTitle}>{sku.name}</h3>
                  <p className={subStyles.skuCardSummary}>{sku.summary}</p>
                  {sku.specGroups[0]?.rows.length ? (
                    <div className={subStyles.skuSpecsList}>
                      {sku.specGroups[0].rows.slice(0, 3).map((row) => (
                        <div key={row.label} className={subStyles.skuSpecRow}>
                          <span>{row.label}</span>
                          <strong>{row.value}</strong>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Quick Technical Spec Modal (keeps visitors seamlessly inside /new) */}
      {selectedSku && (
        <dialog
          ref={dialogRef}
          className={subStyles.skuModalBackdrop}
          aria-label={`${selectedSku.model} ${selectedSku.name}`}
          onCancel={() => setSelectedSku(null)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedSku(null);
          }}
        >
          <div className={subStyles.skuModalBox}>
            <button
              type="button"
              className={subStyles.skuModalClose}
              aria-label={isZh ? "关闭详情" : "Close specification"}
              onClick={() => setSelectedSku(null)}
            >
              <CloseIcon size={18} />
            </button>

            <div className={subStyles.skuModalHeader}>
              <div className={subStyles.skuModalPhoto}>
                <img src={selectedSku.image} alt={selectedSku.name} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span className={subStyles.skuModelCode} style={{ fontSize: 13 }}>
                    {selectedSku.model}
                  </span>
                  <span className={subStyles.skuCatTag}>
                    {catLabel(selectedSku.category)}
                  </span>
                </div>
                <h3 className={styles.cardH3} style={{ margin: 0 }}>
                  {selectedSku.name}
                </h3>
                <p style={{ fontSize: 14, lineHeight: "22px", color: "var(--nf-gray-700)", margin: 0 }}>
                  {selectedSku.summary}
                </p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
                  <Link href={`/new/contact?model=${encodeURIComponent(selectedSku.model)}&intent=quote`} className={styles.pillPrimary}>
                    <span>{isZh ? "预约选型与询价" : "Request Quote / Sample"}</span>
                    <ArrowRightIcon size={16} />
                  </Link>
                  <Link href={selectedSku.href} className={styles.pillOutlineLight}>
                    <span>{isZh ? "查看完整技术规格页" : "Full Spec Sheet"}</span>
                    <ExternalLinkIcon size={15} />
                  </Link>
                </div>
              </div>
            </div>

            {selectedSku.specGroups.length > 0 && (
              <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 18 }}>
                {selectedSku.specGroups.map((group) => (
                  <div key={group.title}>
                    <h4
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        letterSpacing: "0.04em",
                        color: "var(--nf-ink)",
                        textTransform: "uppercase",
                        marginBottom: 8,
                      }}
                    >
                      {group.title}
                    </h4>
                    <div className={subStyles.specTableWrap} style={{ marginTop: 0 }}>
                      <table className={subStyles.specTable}>
                        <tbody>
                          {group.rows.map((r) => (
                            <tr key={r.label}>
                              <th scope="row" style={{ width: "42%" }}>
                                {r.label}
                              </th>
                              <td>{r.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </dialog>
      )}
    </section>
  );
}
