"use client";

import {
  App,
  Card,
  Button,
  Empty,
  Input,
  Segmented,
  Select,
  Space,
  Table,
  Tooltip,
} from "antd";
import { useCallback, useEffect, useState } from "react";
import type { TranslatableEntry } from "@/lib/cms/locales";
import {
  CMS_OVERLAY_LOCALES,
  type CmsActor,
  type CmsDocumentSummary,
  type CmsLocaleOverlay,
  type CmsOverlayLocale,
} from "@/lib/cms/types";
import styles from "../cms.module.css";
import desk from "../../desk.module.css";
import { CheckIcon, ExternalIcon, SparklesIcon } from "./cms-icons";

type CoverageMap = Record<
  string,
  Record<CmsOverlayLocale, "machine_draft" | "draft" | "published">
>;

function friendlyFieldLabel(path: string): string {
  const leaf = path.split(".").pop() || path;
  const map: Record<string, string> = {
    headline: "主标题",
    title: "标题",
    subtitle: "副标题",
    eyebrow: "小标签",
    heading: "区块标题",
    description: "说明",
    body: "正文",
    excerpt: "摘要",
    label: "标签",
    name: "名称",
    heroTitle: "顶部标题",
    heroSubtitle: "顶部副标题",
    heroTagline: "产品标语",
    introHeading: "导语标题",
    introBody: "导语正文",
    challengeHeading: "价值标题",
    challengeBody: "价值正文",
    overviewHeading: "概述标题",
    copyright: "版权声明",
    placeholder: "搜索提示",
    exploreLabel: "导航按钮",
  };
  const cleanLeaf = leaf.replace(/\[\d+\]$/, "");
  return map[cleanLeaf] || cleanLeaf;
}

export function LocalesStudio({ actor }: { actor: CmsActor }) {
  const { message } = App.useApp();
  const [docs, setDocs] = useState<CmsDocumentSummary[]>([]);
  const [coverage, setCoverage] = useState<CoverageMap>({});
  const [filterType, setFilterType] = useState<string>("all");
  const [selectedKey, setSelectedKey] = useState<string>("page:home");
  const [locale, setLocale] = useState<CmsOverlayLocale>("zh");

  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<TranslatableEntry[]>([]);
  const [overlays, setOverlays] = useState<CmsLocaleOverlay[]>([]);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const loadDocsAndCoverage = useCallback(async () => {
    const [dRes, cRes] = await Promise.all([
      fetch("/admin/cms/api/documents", { cache: "no-store" }),
      fetch("/admin/cms/api/locales", { cache: "no-store" }),
    ]);
    const dJson = (await dRes.json()) as { documents?: CmsDocumentSummary[] };
    const cJson = (await cRes.json()) as { coverage?: CoverageMap };
    const list = (dJson.documents ?? []).filter(
      (d) => d.docType !== "chrome_theme" && d.docType !== "partner",
    );
    setDocs(list);
    setCoverage(cJson.coverage ?? {});
  }, []);

  useEffect(() => {
    loadDocsAndCoverage();
  }, [loadDocsAndCoverage]);

  const loadSelectedDoc = useCallback(async (docKey: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/admin/cms/api/locales/${encodeURIComponent(docKey)}`,
        { cache: "no-store" },
      );
      const json = (await res.json()) as {
        ok?: boolean;
        entries?: TranslatableEntry[];
        overlays?: CmsLocaleOverlay[];
      };
      setEntries(json.entries ?? []);
      setOverlays(json.overlays ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedKey) loadSelectedDoc(selectedKey);
  }, [selectedKey, loadSelectedDoc]);

  useEffect(() => {
    const activeOverlay = overlays.find((o) => o.locale === locale);
    const next: Record<string, string> = {};
    if (activeOverlay) {
      for (const [k, v] of Object.entries(activeOverlay.translatedFields)) {
        if (typeof v === "string") next[k] = v;
      }
    }
    setDraftValues(next);
  }, [overlays, locale]);

  async function runAiTranslate() {
    setAiLoading(true);
    try {
      const res = await fetch("/admin/cms/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "translate-doc",
          docKey: selectedKey,
          locale,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        translatedCount?: number;
        totalEntries?: number;
        translations?: Record<string, string>;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        message.error(json.error || "AI 翻译失败");
        return;
      }
      setDraftValues((prev) => ({ ...prev, ...(json.translations ?? {}) }));
      message.success(
        `已完成 AI 翻译（${json.translatedCount ?? 0} / ${json.totalEntries ?? 0} 条），核对后点击发布即可上线`,
      );
    } finally {
      setAiLoading(false);
    }
  }

  async function saveOverlay(status: "draft" | "published") {
    setSaving(true);
    try {
      const res = await fetch(
        `/admin/cms/api/locales/${encodeURIComponent(selectedKey)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            locale,
            translatedFields: draftValues,
            status,
          }),
        },
      );
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        message.error(json.error || "保存失败");
        return;
      }
      message.success(
        status === "published" ? "译文已发布上线" : "译文草稿已保存",
      );
      await Promise.all([loadSelectedDoc(selectedKey), loadDocsAndCoverage()]);
    } finally {
      setSaving(false);
    }
  }

  const activeOverlay = overlays.find((o) => o.locale === locale);
  const translatedCount = entries.filter(
    (e) => (draftValues[e.path] ?? "").trim().length > 0,
  ).length;

  const filteredDocs = docs.filter((d) =>
    filterType === "all" ? true : d.docType === filterType,
  );

  return (
    <div className={styles.directorySplit}>
      {/* Left Document List with Visual 5-Language Dot Matrix */}
      <Card size="small" className={styles.listPanel}>
        <Select
          size="small"
          value={filterType}
          onChange={setFilterType}
          options={[
            { label: `全部页面 (${docs.length})`, value: "all" },
            { label: "首页", value: "page_home" },
            { label: "导航与页脚", value: "chrome_header" },
            { label: "业务部", value: "area" },
            { label: "行业方案", value: "industry" },
            { label: "产品系列", value: "product_line" },
            { label: "新闻动态", value: "article" },
          ]}
        />

        <div className={styles.listScroll}>
          {filteredDocs.map((doc) => {
            const cov = coverage[doc.docKey];
            return (
              <Button
                key={doc.docKey}
                type="text"
                className={`${styles.listRow} ${
                  doc.docKey === selectedKey ? styles.listRowActive : ""
                }`}
                onClick={() => setSelectedKey(doc.docKey)}
              >
                <div className={styles.listRowTitle}>{doc.title}</div>
                <div className={styles.localeDotsRow}>
                  {CMS_OVERLAY_LOCALES.map((loc) => {
                    const st = cov?.[loc.code];
                    return (
                      <Tooltip
                        key={loc.code}
                        title={`${loc.label}：${st === "published" ? "已上线" : st ? "草稿" : "未翻译"}`}
                      >
                        <span className={styles.localeDotBadge}>
                          <span
                            className={`${styles.localeMiniDot} ${
                              st === "published"
                                ? styles.localeMiniDotPublished
                                : st
                                  ? styles.localeMiniDotDraft
                                  : ""
                            }`}
                          />
                          {loc.code.toUpperCase()}
                        </span>
                      </Tooltip>
                    );
                  })}
                </div>
              </Button>
            );
          })}
        </div>
      </Card>

      {/* Right Side-by-Side Translation Table */}
      <Card key={selectedKey} size="small" className={`${styles.surface} ${desk.pageChange}`}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            paddingBottom: 16,
            borderBottom: "1px solid #e6e9ef",
          }}
        >
          <Segmented
            size="small"
            value={locale}
            onChange={(v) => setLocale(v as CmsOverlayLocale)}
            options={CMS_OVERLAY_LOCALES.map((l) => ({
              label: l.label,
              value: l.code,
            }))}
          />

          <Space size={8} wrap>
            <span style={{ fontSize: 12.5, color: "#8590a2" }}>
              已译 {translatedCount}/{entries.length}
              {activeOverlay?.status === "published" ? " · 已上线" : ""}
            </span>

            <Tooltip title="在新窗口预览该语种页面">
              <a
                href={`/admin/cms/preview?docKey=${encodeURIComponent(selectedKey)}&locale=${locale}`}
                target="_blank"
                rel="noreferrer"
                className={styles.iconGhostBtn}
                aria-label="预览译文"
              >
                <ExternalIcon size={15} />
              </a>
            </Tooltip>

            <Button
              size="small"
              loading={aiLoading}
              onClick={() => void runAiTranslate()}
              icon={<SparklesIcon size={13} />}
            >
              AI 一键翻译
            </Button>

            <Button
              size="small"
              loading={saving}
              onClick={() => void saveOverlay("draft")}
            >
              存草稿
            </Button>

            {actor.role === "publisher" && (
              <Button
                size="small"
                type="primary"
                loading={saving}
                onClick={() => void saveOverlay("published")}
                icon={<CheckIcon size={13} />}
              >
                发布上线
              </Button>
            )}
          </Space>
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className={styles.skeletonBar} style={{ height: 42 }} />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="该页面暂无需要翻译的文字" />
        ) : (
          <Table
            size="small"
            rowKey="path"
            pagination={{ pageSize: 15, hideOnSinglePage: true }}
            dataSource={entries}
            columns={[
              {
                title: "英文原文",
                dataIndex: "sourceText",
                width: "46%",
                render: (text: string, row: TranslatableEntry) => (
                  <div>
                    <div style={{ fontSize: 11.5, color: "#8590a2", marginBottom: 2 }}>
                      {friendlyFieldLabel(row.path)}
                    </div>
                    <div style={{ fontSize: 13.5, color: "#374151", lineHeight: 1.5 }}>
                      {text}
                    </div>
                  </div>
                ),
              },
              {
                title: `${CMS_OVERLAY_LOCALES.find((l) => l.code === locale)?.label ?? locale.toUpperCase()}译文（留空默认显示英文）`,
                key: "override",
                width: "54%",
                render: (_: unknown, row: TranslatableEntry) =>
                  row.sourceText.length > 85 ? (
                    <Input.TextArea
                      rows={2}
                      placeholder="留空自动使用英文..."
                      value={draftValues[row.path] ?? ""}
                      onChange={(e) =>
                        setDraftValues((prev) => ({
                          ...prev,
                          [row.path]: e.target.value,
                        }))
                      }
                    />
                  ) : (
                    <Input
                      placeholder="留空自动使用英文..."
                      value={draftValues[row.path] ?? ""}
                      onChange={(e) =>
                        setDraftValues((prev) => ({
                          ...prev,
                          [row.path]: e.target.value,
                        }))
                      }
                    />
                  ),
              },
            ]}
          />
        )}
      </Card>
    </div>
  );
}
