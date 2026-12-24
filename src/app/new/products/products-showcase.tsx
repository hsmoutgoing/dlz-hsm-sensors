"use client";

import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CmsLinkedCatalogueModel, CmsSiteLocale } from "@/lib/cms/types";
import type { CatalogueCategoryDisplay } from "@/lib/cms/featured";
import { modelKey, searchText } from "@/lib/new-fresh/search-ranking";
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
  initialCategory,
  categoryDisplay,
}: {
  models: readonly CmsLinkedCatalogueModel[];
  locale?: CmsSiteLocale;
  initialCategory?: string;
  categoryDisplay?: CatalogueCategoryDisplay[];
}) {
  const isZh = locale === "zh";
  const categoryOrder = [...new Set(["all", ...categoryDisplay?.map(item => item.slug) ?? [], ...CATEGORY_ORDER])];
  const categoryLabels = useMemo(() => ({ ...CATEGORY_LABELS, ...Object.fromEntries((categoryDisplay ?? []).map(row => [row.slug, { zh: row.labelZh, en: row.labelEn }])) }), [categoryDisplay]);
  const [activeCategory, setActiveCategory] = useState(() => models.some(model => model.category === initialCategory) ? initialCategory! : "all");
  const [query, setQuery] = useState("");
  const [spec, setSpec] = useState("");
  const [specValue, setSpecValue] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [selectedSku, setSelectedSku] = useState<CmsLinkedCatalogueModel | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: models.length };
    for (const m of models) {
      map[m.category] = (map[m.category] ?? 0) + 1;
    }
    return map;
  }, [models]);

  const inCategory = useMemo(() => models.filter(model => activeCategory === "all" || model.category === activeCategory), [models, activeCategory]);
  const facets = useMemo(() => {
    const fields = new Map<string, Set<string>>();
    if (activeCategory === "all") return fields;
    for (const model of inCategory) for (const group of model.specGroups) for (const row of group.rows) {
      if (!row.value.trim()) continue;
      if (!fields.has(row.label)) fields.set(row.label, new Set());
      fields.get(row.label)!.add(row.value);
    }
    return fields;
  }, [activeCategory, inCategory]);
  const filtered = useMemo(() => {
    const q = searchText(query);
    return inCategory.filter((m) => {
      if (specValue && !m.specGroups.some(group => group.rows.some(row => row.label === spec && row.value === specValue))) return false;
      if (!q) return true;
      const hay = [
        m.model,
        m.name,
        m.summary,
        m.category,
        categoryLabels[m.category]?.zh ?? "",
        categoryLabels[m.category]?.en ?? "",
        ...m.specGroups.flatMap((g) => g.rows.map((r) => `${r.label} ${r.value}`)),
      ]
        .join(" ")
        .normalize("NFKC").toLowerCase();
      return (modelKey(q) && modelKey(m.model).includes(modelKey(q))) || q.split(/\s+/).every(token => hay.includes(token));
    });
  }, [categoryLabels, inCategory, query, spec, specValue]);

  const compared = chosen.flatMap(key => models.find(model => model.sku === key) ?? []);
  const compareRows = [...new Set(compared.flatMap(model => model.specGroups.flatMap(group => group.rows.map(row => JSON.stringify([group.title, row.label])))))];
  const quote = new URLSearchParams({ intent: "quote", lang: locale });
  if (compared[0]) quote.set("model", compared[0].model);
  for (const model of compared.slice(1)) quote.append("compare", model.model);

  function chooseCategory(category: string) {
    setActiveCategory(category);
    setSpec("");
    setSpecValue("");
  }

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
    (isZh ? categoryLabels[key]?.zh : translate(locale, categoryLabels[key]?.en ?? key)) ?? key;

  return (
    <section
      id="catalogue-66"
      className={subStyles.catalogueSection}
      aria-labelledby="nf-products-catalogue-h2"
    >
      <div className={styles.container}>
        <p className={styles.storyMeta}>
          {isZh ? `${models.length}-SKU 实时同步产品库` : translate(locale, "LIVE {0}-SKU INDUSTRIAL SENSOR CATALOGUE", models.length)}
        </p>
        <h2
          id="nf-products-catalogue-h2"
          className={styles.sectionH2}
          style={{ marginTop: 10 }}
        >
          {isZh ? "工业过程传感与自动化产品全系陈列" : translate(locale, "COMPLETE INDUSTRIAL PROCESS SENSOR PORTFOLIO")}
        </h2>
        <p className={styles.sectionLead}>
          {isZh
            ? "覆盖流量、液位、压力、温度、气体安全、水质分析、位移、超声波、工业物联网与运动控制十大门类，点击任意产品卡片即可查看核心技术参数或预约原厂选型报价。"
            : translate(locale, "Browse all {0} factory-direct instruments across flow, level, pressure, temperature, gas safety, water analysis, displacement, ultrasonic, IIoT, and motion sensing. Click any model card to inspect technical specifications.", models.length)}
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
                    : translate(locale, "Search by model or parameter (e.g. HSM10, HWS10, PDD, laser methane)...")
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <span className={subStyles.catalogueCountText}>
              {isZh
                ? `当前展示 ${filtered.length} / ${models.length} 款在售产品`
                : translate(locale, "Showing {0} of {1} industrial models", filtered.length, models.length)}
            </span>
          </div>

          <div
            className={subStyles.cataloguePills}
            role="tablist"
            aria-label={isZh ? "产品分类筛选" : translate(locale, "Filter products by category")}
          >
            {categoryOrder.filter((k) => k === "all" || (counts[k] ?? 0) > 0).map(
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
                    onClick={() => chooseCategory(cat)}
                  >
                    <span>{catLabel(cat)}</span>
                    <span style={{ opacity: 0.78 }}>({counts[cat] ?? 0})</span>
                  </button>
                );
              },
            )}
          </div>
          {facets.size > 0 && <div className={subStyles.selectionTools}>
            <select className={subStyles.wtbSelect} value={spec} aria-label={isZh ? "技术参数" : translate(locale, "Technical parameter")} onChange={event => { setSpec(event.target.value); setSpecValue(""); }}>
              <option value="">{isZh ? "按技术参数筛选" : translate(locale, "Filter by specification")}</option>
              {[...facets.keys()].sort().map(label => <option key={label}>{label}</option>)}
            </select>
            {spec && <select className={subStyles.wtbSelect} value={specValue} aria-label={isZh ? "参数值" : translate(locale, "Parameter value")} onChange={event => setSpecValue(event.target.value)}>
              <option value="">{isZh ? "全部参数值" : translate(locale, "All values")}</option>
              {[...facets.get(spec) ?? []].sort().map(value => <option key={value}>{value}</option>)}
            </select>}
          </div>}
          {compared.length > 0 && <div className={subStyles.selectionTools}>
            <span role="status">{isZh ? "同类型号对比（最多 4 款）" : translate(locale, "Compare up to 4 models in one category")}</span>
            {compared.map(model => <button key={model.sku} type="button" className={subStyles.cataloguePill} onClick={() => setChosen(previous => previous.filter(key => key !== model.sku))}>{model.model} ×</button>)}
            <button type="button" disabled={compared.length < 2} className={subStyles.cataloguePill} aria-expanded={compareOpen && compared.length > 1} onClick={() => setCompareOpen(!compareOpen)}>{isZh ? "对比参数" : translate(locale, "Compare specifications")}</button>
          </div>}
          {compareOpen && compared.length > 1 && <div>
            <div className={subStyles.specTableWrap} tabIndex={0} aria-label={isZh ? "型号参数对比表" : translate(locale, "Model comparison table")}>
              <table className={subStyles.specTable}>
                <thead><tr><th scope="col">{isZh ? "技术参数" : translate(locale, "Specification")}</th>{compared.map(model => <th key={model.sku} scope="col"><Link href={model.href + "?lang=" + locale}>{model.model}</Link></th>)}</tr></thead>
                <tbody>{compareRows.map(key => {
                  const [group, label] = JSON.parse(key) as [string, string];
                  return <tr key={key}><th scope="row">{group} · {label}</th>{compared.map(model => <td key={model.sku}>{model.specGroups.find(item => item.title === group)?.rows.find(row => row.label === label)?.value || "—"}</td>)}</tr>;
                })}</tbody>
              </table>
            </div>
            <Link className={styles.pillPrimary} href={"/new/contact?" + quote}>{isZh ? "询价所选型号" : translate(locale, "Request a quote for these models")}</Link>
          </div>}
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: "48px 0", textAlign: "center" }}>
            <p className={styles.sectionLead} style={{ marginInline: "auto" }}>
              {isZh
                ? "未找到匹配的传感器型号，请尝试其他关键词或重置分类筛选。"
                : translate(locale, "No sensor models matched your search. Try another keyword or reset the category filter.")}
            </p>
            <button
              type="button"
              className={styles.pillOutlineLight}
              style={{ marginTop: 16 }}
              onClick={() => {
                chooseCategory("all");
                setQuery("");
              }}
            >
              <span>{isZh ? `显示全部 ${models.length} 款产品` : translate(locale, "Show all {0} models", models.length)}</span>
            </button>
          </div>
        ) : (
          <div className={subStyles.catalogueGrid}>
            {filtered.map((sku, idx) => (
              <div key={sku.sku} className={subStyles.comparableCard}>
              <button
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
              <label className={subStyles.compareToggle}>
                <input type="checkbox" checked={chosen.includes(sku.sku)}
                  disabled={!chosen.includes(sku.sku) && (chosen.length >= 4 || Boolean(compared[0] && compared[0].category !== sku.category))}
                  onChange={event => setChosen(previous => event.target.checked ? [...previous, sku.sku] : previous.filter(key => key !== sku.sku))} />
                {isZh ? "对比 " : translate(locale, "Compare ")}{sku.model}
              </label>
              </div>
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
              aria-label={isZh ? "关闭详情" : translate(locale, "Close specification")}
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
                    <span>{isZh ? "预约选型与询价" : translate(locale, "Request Quote / Sample")}</span>
                    <ArrowRightIcon size={16} />
                  </Link>
                  <Link href={selectedSku.href + "?lang=" + locale} className={styles.pillOutlineLight}>
                    <span>{isZh ? "查看完整技术规格页" : translate(locale, "Full Spec Sheet")}</span>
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
