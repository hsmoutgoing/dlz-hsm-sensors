"use client";

import { Button, Card, Empty, Input, Segmented, Select, Switch, Tooltip } from "antd";
import { useCallback, useEffect, useState } from "react";
import { useAdminLeave } from "@/components/admin-workspace";
import type {
  CmsActor,
  CmsDocumentDetail,
  CmsDocumentSummary,
  CmsLinkedCatalogueModel,
  CmsProductLinePayload,
} from "@/lib/cms/types";
import styles from "../cms.module.css";
import desk from "../../desk.module.css";
import { AssetPickerModal } from "./asset-picker-modal";
import { ExternalIcon } from "./cms-icons";
import { MediaSlotPicker } from "./media-slot-picker";
import { DownloadEditor } from "./download-editor";
import { useCmsDocument } from "./use-cms-document";
import { WorkflowBar } from "./workflow-bar";

export function ProductLinesStudio({ actor, initialKey }: { actor: CmsActor; initialKey?: string }) {
  const confirmLeave = useAdminLeave();
  const [list, setList] = useState<CmsDocumentSummary[]>([]);
  const [skus, setSkus] = useState<CmsLinkedCatalogueModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState<string | null>(initialKey ?? null);
  const [subTab, setSubTab] = useState<"basic" | "benefits">("basic");
  const [posterPicker, setPosterPicker] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [docsRes, skusRes] = await Promise.all([
        fetch("/admin/cms/api/documents?docType=product_line", {
          cache: "no-store",
        }),
        fetch("/admin/cms/api/catalogue-skus", { cache: "no-store" }),
      ]);
      const docsJson = (await docsRes.json()) as {
        documents?: CmsDocumentSummary[];
      };
      const skusJson = (await skusRes.json()) as {
        skus?: CmsLinkedCatalogueModel[];
      };
      const rows = docsJson.documents ?? [];
      setList(rows);
      setSkus(skusJson.skus ?? []);
      setSelectedKey((prev) =>
        prev && rows.some((r) => r.docKey === prev)
          ? prev
          : rows[0]?.docKey ?? null,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const editor = useCmsDocument<CmsProductLinePayload>(selectedKey);
  const locked = Boolean(editor.doc?.submitted);
  const skuById = new Map(skus.map((s) => [s.sku, s]));
  const boundSkus = (editor.value?.linkedCatalogueSkus ?? [])
    .map((id) => skuById.get(id))
    .filter((x): x is CmsLinkedCatalogueModel => Boolean(x));

  const activeRev =
    editor.doc?.submitted?.id ??
    editor.doc?.draft?.id ??
    editor.doc?.published?.id ??
    "";
  const previewUrl = selectedKey
    ? `/admin/cms/preview?docKey=${encodeURIComponent(selectedKey)}&rev=${encodeURIComponent(activeRev)}&v=${editor.previewNonce}`
    : "";

  return (
    <div className={styles.directorySplit}>
      {/* Left Product Series List */}
      <Card size="small" className={styles.listPanel}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "2px 4px",
            fontSize: 13,
            color: "#5b6472",
            fontWeight: 500,
          }}
        >
          <span>旗舰系列</span>
          <span>{skus.length} 款传感器可关联</span>
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className={styles.skeletonBar} style={{ height: 42 }} />
            ))}
          </div>
        ) : (
          <div className={styles.listScroll}>
            {list.map((item) => (
              <Button
                key={item.docKey}
                type="text"
                className={`${styles.listRow} ${
                  item.docKey === selectedKey ? styles.listRowActive : ""
                }`}
                onClick={() => { if (item.docKey !== selectedKey && confirmLeave()) setSelectedKey(item.docKey); }}
              >
                <div className={styles.listRowTitle}>{item.title}</div>
                <div className={styles.listRowMeta}>
                  <span
                    className={`${styles.statusDot} ${
                      item.workflow === "review"
                        ? styles.statusDotWarn
                        : item.workflow === "draft"
                          ? styles.statusDotBlue
                          : styles.statusDotOk
                    }`}
                  />
                  <span>
                    {item.workflow === "review"
                      ? "审核中"
                      : item.workflow === "draft"
                        ? "草稿"
                        : item.listed ? "已上线" : "已下架"}
                  </span>
                </div>
              </Button>
            ))}
          </div>
        )}
      </Card>

      {/* Right Clean Product Series Editor */}
      <Card key={selectedKey} size="small" className={`${styles.surface} ${desk.pageChange}`}>
        {editor.loading || !editor.doc || !editor.value ? (
          selectedKey ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className={styles.skeletonBar} style={{ width: "45%" }} />
              <div className={styles.skeletonBar} style={{ width: "100%", height: 156 }} />
              <div className={styles.skeletonBar} style={{ width: "100%", height: 40 }} />
            </div>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="从左侧选择一个产品系列" />
          )
        ) : (
          <>
            <WorkflowBar
              doc={editor.doc}
              onListingChange={async listed => {
                await editor.runCommand({ action: listed ? "list" : "unlist", expectedHead: editor.doc!.head },
                  listed ? "已重新上架" : "已下架");
                await loadAll();
              }}
              actor={actor}
              diff={editor.diff}
              dirty={editor.dirty}
              busy={editor.busy}
              lastPurgeNote={editor.lastPurgeNote}
              onSaveDraft={async () => {
                const res = await editor.runCommand(
                  {
                    action: "save",
                    expectedHead: editor.doc!.head,
                    payload: editor.value as unknown as Record<string, unknown>,
                    note: "更新产品系列",
                  },
                  "草稿已保存",
                );
                await loadAll();
                return res;
              }}
              onDiscardDraft={async () => {
                if (!editor.doc?.draft) return;
                await editor.runCommand(
                  {
                    action: "discard-draft",
                    expectedHead: editor.doc.head,
                    expectedDraft: editor.doc.draft.id,
                  },
                  "已恢复线上版本",
                );
                await loadAll();
              }}
              onSubmitReview={async (freshDoc) => {
                await editor.runCommand(
                  { action: "submit", expectedHead: freshDoc?.head ?? editor.doc!.head },
                  "已提交审核",
                );
                await loadAll();
              }}
              onPublish={async (directFromDraft, freshDoc?: CmsDocumentDetail) => {
                const target = freshDoc ?? editor.doc!;
                await editor.runCommand(
                  {
                    action: "publish",
                    expectedHead: target.head,
                    expectedSubmission: target.submitted?.id,
                    directFromDraft,
                  },
                  "产品系列已发布上线",
                );
                await loadAll();
              }}
              onReject={async (reason) => {
                if (!editor.doc?.submitted) return;
                await editor.runCommand(
                  {
                    action: "reject",
                    expectedHead: editor.doc.head,
                    expectedSubmission: editor.doc.submitted.id,
                    reason,
                  },
                  "已退回草稿",
                );
                await loadAll();
              }}
              onRollback={async (revisionId) => {
                await editor.runCommand(
                  { action: "rollback", expectedHead: editor.doc!.head, revisionId },
                  "已恢复历史版本",
                );
                await loadAll();
              }}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              <Segmented
                size="small"
                value={subTab}
                onChange={(v) => setSubTab(v as "basic" | "benefits")}
                options={[
                  { label: "基础与关联型号", value: "basic" },
                  { label: `核心优势 (${editor.value.benefits.length})`, value: "benefits" },
                ]}
              />
              {previewUrl && (
                <Tooltip title="在新窗口预览产品页">
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.iconGhostBtn}
                    aria-label="预览产品页"
                  >
                    <ExternalIcon size={15} />
                  </a>
                </Tooltip>
              )}
            </div>

            {subTab === "basic" ? (
              <div>
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>
                    <span>关联传感器型号（已选 {boundSkus.length} 款）</span>
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: 12.5,
                        color: "#5b6472",
                        cursor: "pointer",
                      }}
                    >
                      <span>同步目录参数</span>
                      <Switch
                        size="small"
                        disabled={locked}
                        checked={editor.value.syncCatalogueSpecs !== false}
                        onChange={(v) =>
                          editor.updateLocal((p) => ({ ...p, syncCatalogueSpecs: v }))
                        }
                      />
                    </label>
                  </div>

                  <Select
                    mode="multiple"
                    allowClear
                    showSearch
                    style={{ width: "100%" }}
                    disabled={locked}
                    placeholder="搜索并选择要展示在该系列下的传感器型号..."
                    optionFilterProp="label"
                    value={[...(editor.value.linkedCatalogueSkus ?? [])]}
                    onChange={(vals) =>
                      editor.updateLocal((p) => ({
                        ...p,
                        linkedCatalogueSkus: vals,
                        catalogueLinksConfirmed: true,
                      }))
                    }
                    options={skus.map((s) => ({
                      value: s.sku,
                      label: `${s.model} · ${s.name}`,
                    }))}
                  />

                  {boundSkus.length > 0 && (
                    <div className={styles.skuChipGrid} style={{ marginTop: 10 }}>
                      {boundSkus.map((s) => (
                        <a
                          key={s.sku}
                          href={s.href}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.skuChip}
                        >
                          <span className={styles.skuCode}>{s.model}</span>
                          <span>{s.name}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <DownloadEditor product disabled={locked} items={editor.value.downloads}
                    onChange={downloads => editor.updateLocal(payload => ({ ...payload, downloads }))} />

                <hr className={styles.sectionDivider} />

                <div style={{ marginTop: 14 }}>
                  <MediaSlotPicker
                    label="产品主图"
                    value={editor.value.heroPoster}
                    kind="image"
                    aspect="16/9"
                    disabled={locked}
                    onChange={(url) =>
                      editor.updateLocal((p) => ({ ...p, heroPoster: url }))
                    }
                    onPickFromLibrary={() => setPosterPicker(true)}
                  />

                  <div className={styles.twoCol}>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>系列标题</div>
                      <Input
                        disabled={locked}
                        value={editor.value.heroTitle}
                        onChange={(e) =>
                          editor.updateLocal((p) => ({ ...p, heroTitle: e.target.value }))
                        }
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>简短标语</div>
                      <Input
                        disabled={locked}
                        value={editor.value.heroTagline}
                        onChange={(e) =>
                          editor.updateLocal((p) => ({
                            ...p,
                            heroTagline: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>概述标题</div>
                    <Input
                      disabled={locked}
                      value={editor.value.overviewHeading}
                      onChange={(e) =>
                        editor.updateLocal((p) => ({
                          ...p,
                          overviewHeading: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>概述正文（空行分段）</div>
                    <Input.TextArea
                      rows={4}
                      disabled={locked}
                      value={editor.value.overviewParagraphs.join("\n\n")}
                      onChange={(e) =>
                        editor.updateLocal((p) => ({
                          ...p,
                          overviewParagraphs: e.target.value
                            .split(/\n{2,}/)
                            .map((l) => l.trim())
                            .filter(Boolean),
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.twoCol}>
                {editor.value.benefits.map((b, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 16,
                      borderRadius: 10,
                      border: "1px solid #e6e9ef",
                      background: "#fafbfc",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <Input
                      disabled={locked}
                      style={{ fontWeight: 600 }}
                      value={b.title}
                      placeholder="优势标题"
                      onChange={(e) =>
                        editor.updateLocal((p) => {
                          const next = [...p.benefits];
                          next[idx] = { ...next[idx]!, title: e.target.value };
                          return { ...p, benefits: next };
                        })
                      }
                    />
                    <Input.TextArea
                      rows={3}
                      disabled={locked}
                      value={b.body}
                      placeholder="具体说明"
                      onChange={(e) =>
                        editor.updateLocal((p) => {
                          const next = [...p.benefits];
                          next[idx] = { ...next[idx]!, body: e.target.value };
                          return { ...p, benefits: next };
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Card>

      <AssetPickerModal
        open={posterPicker}
        kind="image"
        defaultPreset="16x9-L"
        onCancel={() => setPosterPicker(false)}
        onSelect={(url) =>
          editor.updateLocal((p) => ({ ...p, heroPoster: url }))
        }
      />
    </div>
  );
}
