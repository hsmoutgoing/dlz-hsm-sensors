"use client";

import {
  App,
  Card,
  Button,
  Empty,
  Input,
  Modal,
  Segmented,
  Select,
  Tooltip,
} from "antd";
import { useCallback, useEffect, useState } from "react";
import { useAdminLeave } from "@/components/admin-workspace";
import type {
  CmsActor,
  CmsBusinessAreaPayload,
  CmsDocumentDetail,
  CmsDocumentSummary,
  CmsImagePreset,
  CmsIndustryPayload,
  CmsLinkedCatalogueModel,
} from "@/lib/cms/types";
import styles from "../cms.module.css";
import desk from "../../desk.module.css";
import { AssetPickerModal } from "./asset-picker-modal";
import { ExternalIcon, PlusIcon, SlidersIcon } from "./cms-icons";
import { MediaSlotPicker } from "./media-slot-picker";
import { useCmsDocument } from "./use-cms-document";
import { WorkflowBar } from "./workflow-bar";

type Mode = "industry" | "area";

function autoSlug(name: string): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return ascii.length >= 2 ? ascii : `item-${Date.now().toString(36)}`;
}

export function AreasIndustriesStudio({ actor, initialKey }: { actor: CmsActor; initialKey?: string }) {
  const { message } = App.useApp();
  const confirmLeave = useAdminLeave();
  const [mode, setMode] = useState<Mode>(initialKey?.startsWith("area:") ? "area" : "industry");
  const [subTab, setSubTab] = useState<"basic" | "details">("basic");
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [list, setList] = useState<CmsDocumentSummary[]>([]);
  const [skus, setSkus] = useState<CmsLinkedCatalogueModel[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/admin/cms/api/catalogue-skus", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      setSkus((await response.json()).skus ?? []);
    }).catch(() => { if (!controller.signal.aborted) message.error("无法加载可关联型号"); });
    return () => controller.abort();
  }, []);
  const [loadingList, setLoadingList] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(initialKey ?? null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSubtitle, setNewSubtitle] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [showCustomSlug, setShowCustomSlug] = useState(false);

  const [picker, setPicker] = useState<{
    open: boolean;
    preset: CmsImagePreset;
    onPick: (url: string) => void;
  }>({ open: false, preset: "16x9-L", onPick: () => undefined });

  const loadList = useCallback(async (targetMode: Mode) => {
    setLoadingList(true);
    try {
      const res = await fetch(`/admin/cms/api/documents?docType=${targetMode}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        documents?: CmsDocumentSummary[];
      };
      const rows = json.documents ?? [];
      setList(rows);
      setSelectedKey((prev) =>
        prev && rows.some((r) => r.docKey === prev)
          ? prev
          : rows[0]?.docKey ?? null,
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadList(mode);
  }, [mode, loadList]);

  const indEditor = useCmsDocument<CmsIndustryPayload>(
    mode === "industry" ? selectedKey : null,
  );
  const areaEditor = useCmsDocument<CmsBusinessAreaPayload>(
    mode === "area" ? selectedKey : null,
  );
  const activeEditor = mode === "industry" ? indEditor : areaEditor;

  const filtered = list.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.slug.toLowerCase().includes(q)
    );
  });

  async function handleCreate() {
    if (!newName.trim()) {
      message.warning("请先填写名称");
      return;
    }
    const cleanSlug = (customSlug.trim() || autoSlug(newName))
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");
    setCreating(true);
    try {
      const defaultHero =
        "https://media-d.global.abb/is/image/abbc/heavy-industry-engineers-stand-in-manufacturing-factory-31:16x9-L";
      const payload =
        mode === "industry"
          ? {
              slug: cleanSlug || autoSlug(newName),
              name: newName.trim(),
              heroSubtitle:
                newSubtitle.trim() ||
                "Enabling cleaner, leaner and more reliable industrial operations",
              heroImage: defaultHero,
              introHeading: `TRANSFORMING ${newName.trim().toUpperCase()} OPERATIONS`,
              introBody:
                "Precision industrial sensing, electrification and automation engineered for demanding continuous process environments.",
              stats: [
                { value: "99.9%", label: "Target instrumentation reliability" },
                { value: "-20%", label: "Energy and downtime reduction" },
                { value: "24/7", label: "Real-time digital telemetry" },
              ],
              solutionTabs: [
                {
                  id: "sensing",
                  label: "Precision sensing",
                  title: "Rugged flow, level and pressure visibility",
                  body: "Deploy factory-calibrated sensors built for extreme industrial environments.",
                  imageSrc: defaultHero,
                  ctaLabel: "Contact our experts",
                  ctaHref: "/new/contact",
                },
              ],
              linkedCatalogueSkus: [],
            }
          : {
              slug: cleanSlug || autoSlug(newName),
              name: newName.trim(),
              heroSubtitle:
                newSubtitle.trim() ||
                "Leading electrification, sensing and automation solutions",
              heroImage: defaultHero,
              challengeHeading: `ADVANCING ${newName.trim().toUpperCase()} PERFORMANCE`,
              challengeBody:
                "Delivering resilient hardware and digital analytics to help industries outrun leaner and cleaner.",
              videoPoster: defaultHero,
              subNavLinks: [
                { label: "Products", href: "/new/products/gofa" },
                { label: "Industries", href: "/new/industries" },
                { label: "Contact", href: "/new/contact" },
              ],
              offerings: [
                {
                  title: `${newName.trim()} Flagship Suite`,
                  subtitle: "High-accuracy industrial sensing & control",
                  href: "/new/products/gofa",
                  imageSrc:
                    "https://media-d.global.abb/is/image/abbc/Data%20center%20Industries%20section:3x4-L",
                },
              ],
            };

      const res = await fetch("/admin/cms/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType: mode,
          payload,
          note: `新建${mode === "industry" ? "行业" : "业务部"}`,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        document?: { docKey: string };
        error?: string;
      };
      if (!res.ok || !json.ok || !json.document) {
        message.error(json.error || "创建失败");
        return;
      }
      message.success("已创建草稿");
      setCreateOpen(false);
      setNewName("");
      setNewSubtitle("");
      setCustomSlug("");
      setShowCustomSlug(false);
      await loadList(mode);
      setSelectedKey(json.document.docKey);
    } finally {
      setCreating(false);
    }
  }

  const locked = Boolean(activeEditor.doc?.submitted);
  const activeRev =
    activeEditor.doc?.submitted?.id ??
    activeEditor.doc?.draft?.id ??
    activeEditor.doc?.published?.id ??
    "";
  const previewUrl = selectedKey
    ? `/admin/cms/preview?docKey=${encodeURIComponent(selectedKey)}&rev=${encodeURIComponent(activeRev)}&v=${activeEditor.previewNonce}`
    : "";

  return (
    <div className={styles.directorySplit}>
      {/* Left Directory */}
      <Card size="small" className={styles.listPanel}>
        <Segmented
          block
          size="small"
          value={mode}
          onChange={(v) => {
            if (!confirmLeave()) return;
            setMode(v as Mode);
            setSelectedKey(null);
            setSubTab("basic");
            setActiveCardIdx(0);
          }}
          options={[
            { label: "行业方案", value: "industry" },
            { label: "业务部", value: "area" },
          ]}
        />

        <div className={styles.listToolbar}>
          <Input
            size="small"
            allowClear
            placeholder="搜索..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button
            size="small"
            type="primary"
            icon={<PlusIcon size={14} />}
            onClick={() => { if (confirmLeave()) setCreateOpen(true); }}
          >
            新建
          </Button>
        </div>

        {loadingList ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className={styles.skeletonBar} style={{ height: 42 }} />
            ))}
          </div>
        ) : (
          <div className={styles.listScroll}>
            {filtered.map((item) => (
              <Button
                key={item.docKey}
                type="text"
                className={`${styles.listRow} ${
                  item.docKey === selectedKey ? styles.listRowActive : ""
                }`}
                onClick={() => {
                  if (item.docKey !== selectedKey && confirmLeave()) setSelectedKey(item.docKey);
                  setActiveCardIdx(0);
                }}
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

      {/* Right Clean Editor */}
      <Card key={selectedKey} size="small" className={`${styles.surface} ${desk.pageChange}`}>
        {activeEditor.loading || !activeEditor.doc || !activeEditor.value ? (
          selectedKey ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className={styles.skeletonBar} style={{ width: "45%" }} />
              <div className={styles.skeletonBar} style={{ width: "100%", height: 156 }} />
              <div className={styles.skeletonBar} style={{ width: "100%", height: 38 }} />
            </div>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="从左侧选择一项开始编辑" />
          )
        ) : (
          <>
            <WorkflowBar
              doc={activeEditor.doc}
              onListingChange={async listed => {
                await activeEditor.runCommand({ action: listed ? "list" : "unlist", expectedHead: activeEditor.doc!.head },
                  listed ? "已重新上架" : "已下架");
                await loadList(mode);
              }}
              actor={actor}
              diff={activeEditor.diff}
              dirty={activeEditor.dirty}
              busy={activeEditor.busy}
              lastPurgeNote={activeEditor.lastPurgeNote}
              onSaveDraft={async () => {
                const res = await activeEditor.runCommand(
                  {
                    action: "save",
                    expectedHead: activeEditor.doc!.head,
                    payload: activeEditor.value as unknown as Record<string, unknown>,
                    note: `更新${mode === "industry" ? "行业" : "业务部"}`,
                  },
                  "草稿已保存",
                );
                await loadList(mode);
                return res;
              }}
              onDiscardDraft={async () => {
                if (!activeEditor.doc?.draft) return;
                await activeEditor.runCommand(
                  {
                    action: "discard-draft",
                    expectedHead: activeEditor.doc.head,
                    expectedDraft: activeEditor.doc.draft.id,
                  },
                  "已恢复线上版本",
                );
                await loadList(mode);
              }}
              onSubmitReview={async (freshDoc) => {
                await activeEditor.runCommand(
                  { action: "submit", expectedHead: freshDoc?.head ?? activeEditor.doc!.head },
                  "已提交审核",
                );
                await loadList(mode);
              }}
              onPublish={async (directFromDraft, freshDoc?: CmsDocumentDetail) => {
                const target = freshDoc ?? activeEditor.doc!;
                await activeEditor.runCommand(
                  {
                    action: "publish",
                    expectedHead: target.head,
                    expectedSubmission: target.submitted?.id,
                    directFromDraft,
                  },
                  "已发布上线",
                );
                await loadList(mode);
              }}
              onReject={async (reason) => {
                if (!activeEditor.doc?.submitted) return;
                await activeEditor.runCommand(
                  {
                    action: "reject",
                    expectedHead: activeEditor.doc.head,
                    expectedSubmission: activeEditor.doc.submitted.id,
                    reason,
                  },
                  "已退回草稿",
                );
                await loadList(mode);
              }}
              onRollback={async (revisionId) => {
                await activeEditor.runCommand(
                  { action: "rollback", expectedHead: activeEditor.doc!.head, revisionId },
                  "已恢复历史版本",
                );
                await loadList(mode);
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
                onChange={(v) => setSubTab(v as "basic" | "details")}
                options={[
                  { label: "封面与介绍", value: "basic" },
                  {
                    label: mode === "industry" ? "核心指标与方案" : "核心业务卡片",
                    value: "details",
                  },
                ]}
              />
              {previewUrl && (
                <Tooltip title="在新窗口预览页面">
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.iconGhostBtn}
                    aria-label="预览页面"
                  >
                    <ExternalIcon size={15} />
                  </a>
                </Tooltip>
              )}
            </div>

            {mode === "industry" && indEditor.value && subTab === "basic" && (
              <div>
                <div className={styles.fieldGroup}>
                  <label htmlFor="industry-models" className={styles.fieldLabelRow}>关联已上市型号</label>
                  <Select id="industry-models" mode="multiple" showSearch={{ optionFilterProp: "label" }}
                    maxCount={24} style={{ width: "100%" }} disabled={locked}
                    value={[...(indEditor.value.linkedCatalogueSkus ?? [])]}
                    options={skus.map(item => ({ value: item.sku, label: item.model + " · " + item.name }))}
                    onChange={linkedCatalogueSkus => indEditor.updateLocal(previous => ({ ...previous, linkedCatalogueSkus }))} />
                </div>
                <MediaSlotPicker
                  label="顶部横幅大图"
                  value={indEditor.value.heroImage}
                  kind="image"
                  aspect="16/9"
                  disabled={locked}
                  onChange={(url) =>
                    indEditor.updateLocal((p) => ({ ...p, heroImage: url }))
                  }
                  onPickFromLibrary={() =>
                    setPicker({
                      open: true,
                      preset: "16x9-L",
                      onPick: (url) =>
                        indEditor.updateLocal((p) => ({ ...p, heroImage: url })),
                    })
                  }
                />

                <div className={styles.twoCol}>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>行业名称</div>
                    <Input
                      disabled={locked}
                      value={indEditor.value.name}
                      onChange={(e) =>
                        indEditor.updateLocal((p) => ({ ...p, name: e.target.value }))
                      }
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>一句话副标题</div>
                    <Input
                      disabled={locked}
                      value={indEditor.value.heroSubtitle}
                      onChange={(e) =>
                        indEditor.updateLocal((p) => ({
                          ...p,
                          heroSubtitle: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>导语标题</div>
                  <Input
                    disabled={locked}
                    value={indEditor.value.introHeading}
                    onChange={(e) =>
                      indEditor.updateLocal((p) => ({
                        ...p,
                        introHeading: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>导语正文</div>
                  <Input.TextArea
                    rows={4}
                    disabled={locked}
                    value={indEditor.value.introBody}
                    onChange={(e) =>
                      indEditor.updateLocal((p) => ({
                        ...p,
                        introBody: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {mode === "industry" && indEditor.value && subTab === "details" && (
              <div>
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>亮点数据指标</div>
                  <div className={styles.colorGrid}>
                    {indEditor.value.stats.map((st, idx) => (
                      <div key={idx} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        <Input
                          disabled={locked}
                          style={{ fontWeight: 600 }}
                          value={st.value}
                          placeholder="数值"
                          onChange={(e) =>
                            indEditor.updateLocal((p) => {
                              const next = [...p.stats];
                              next[idx] = { ...next[idx]!, value: e.target.value };
                              return { ...p, stats: next };
                            })
                          }
                        />
                        <Input.TextArea
                          rows={2}
                          size="small"
                          disabled={locked}
                          value={st.label}
                          placeholder="说明"
                          onChange={(e) =>
                            indEditor.updateLocal((p) => {
                              const next = [...p.stats];
                              next[idx] = { ...next[idx]!, label: e.target.value };
                              return { ...p, stats: next };
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <hr className={styles.sectionDivider} />

                <div className={styles.fieldGroup} style={{ marginTop: 14 }}>
                  <div className={styles.fieldLabelRow}>解决方案切换页</div>
                  <div className={styles.itemStrip}>
                    {indEditor.value.solutionTabs.map((tab, idx) => (
                      <Button
                        key={tab.id}
                        type="default"
                        className={`${styles.itemPill} ${styles.itemPillNoThumb} ${
                          idx === activeCardIdx ? styles.itemPillActive : ""
                        }`}
                        onClick={() => setActiveCardIdx(idx)}
                      >
                        {tab.label}
                      </Button>
                    ))}
                  </div>
                </div>

                {indEditor.value.solutionTabs[activeCardIdx] && (
                  <>
                    <div className={styles.twoCol}>
                      <div className={styles.fieldGroup}>
                        <div className={styles.fieldLabelRow}>标签名</div>
                        <Input
                          disabled={locked}
                          value={indEditor.value.solutionTabs[activeCardIdx]!.label}
                          onChange={(e) =>
                            indEditor.updateLocal((p) => {
                              const next = [...p.solutionTabs];
                              next[activeCardIdx] = {
                                ...next[activeCardIdx]!,
                                label: e.target.value,
                              };
                              return { ...p, solutionTabs: next };
                            })
                          }
                        />
                      </div>
                      <div className={styles.fieldGroup}>
                        <div className={styles.fieldLabelRow}>方案标题</div>
                        <Input
                          disabled={locked}
                          value={indEditor.value.solutionTabs[activeCardIdx]!.title}
                          onChange={(e) =>
                            indEditor.updateLocal((p) => {
                              const next = [...p.solutionTabs];
                              next[activeCardIdx] = {
                                ...next[activeCardIdx]!,
                                title: e.target.value,
                              };
                              return { ...p, solutionTabs: next };
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>方案说明</div>
                      <Input.TextArea
                        rows={3}
                        disabled={locked}
                        value={indEditor.value.solutionTabs[activeCardIdx]!.body}
                        onChange={(e) =>
                          indEditor.updateLocal((p) => {
                            const next = [...p.solutionTabs];
                            next[activeCardIdx] = {
                              ...next[activeCardIdx]!,
                              body: e.target.value,
                            };
                            return { ...p, solutionTabs: next };
                          })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {mode === "area" && areaEditor.value && subTab === "basic" && (
              <div>
                <MediaSlotPicker
                  label="顶部横幅大图"
                  value={areaEditor.value.heroImage}
                  kind="image"
                  aspect="16/9"
                  disabled={locked}
                  onChange={(url) =>
                    areaEditor.updateLocal((p) => ({ ...p, heroImage: url }))
                  }
                  onPickFromLibrary={() =>
                    setPicker({
                      open: true,
                      preset: "16x9-L",
                      onPick: (url) =>
                        areaEditor.updateLocal((p) => ({ ...p, heroImage: url })),
                    })
                  }
                />

                <div className={styles.twoCol}>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>业务部名称</div>
                    <Input
                      disabled={locked}
                      value={areaEditor.value.name}
                      onChange={(e) =>
                        areaEditor.updateLocal((p) => ({ ...p, name: e.target.value }))
                      }
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>副标题</div>
                    <Input
                      disabled={locked}
                      value={areaEditor.value.heroSubtitle}
                      onChange={(e) =>
                        areaEditor.updateLocal((p) => ({
                          ...p,
                          heroSubtitle: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>核心价值标题</div>
                  <Input
                    disabled={locked}
                    value={areaEditor.value.challengeHeading}
                    onChange={(e) =>
                      areaEditor.updateLocal((p) => ({
                        ...p,
                        challengeHeading: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>核心价值说明</div>
                  <Input.TextArea
                    rows={4}
                    disabled={locked}
                    value={areaEditor.value.challengeBody}
                    onChange={(e) =>
                      areaEditor.updateLocal((p) => ({
                        ...p,
                        challengeBody: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {mode === "area" && areaEditor.value && subTab === "details" && (
              <div>
                <div className={styles.itemStrip}>
                  {areaEditor.value.offerings.map((off, idx) => (
                    <Button
                      key={idx}
                      type="default"
                      className={`${styles.itemPill} ${styles.itemPillNoThumb} ${
                        idx === activeCardIdx ? styles.itemPillActive : ""
                      }`}
                      onClick={() => setActiveCardIdx(idx)}
                    >
                      {off.title}
                    </Button>
                  ))}
                </div>

                {areaEditor.value.offerings[activeCardIdx] && (
                  <>
                    <div className={styles.twoCol}>
                      <div className={styles.fieldGroup}>
                        <div className={styles.fieldLabelRow}>卡片标题</div>
                        <Input
                          disabled={locked}
                          value={areaEditor.value.offerings[activeCardIdx]!.title}
                          onChange={(e) =>
                            areaEditor.updateLocal((p) => {
                              const next = [...p.offerings];
                              next[activeCardIdx] = {
                                ...next[activeCardIdx]!,
                                title: e.target.value,
                              };
                              return { ...p, offerings: next };
                            })
                          }
                        />
                      </div>
                      <div className={styles.fieldGroup}>
                        <div className={styles.fieldLabelRow}>跳转地址</div>
                        <Input
                          disabled={locked}
                          value={areaEditor.value.offerings[activeCardIdx]!.href}
                          onChange={(e) =>
                            areaEditor.updateLocal((p) => {
                              const next = [...p.offerings];
                              next[activeCardIdx] = {
                                ...next[activeCardIdx]!,
                                href: e.target.value,
                              };
                              return { ...p, offerings: next };
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>简短说明</div>
                      <Input
                        disabled={locked}
                        value={areaEditor.value.offerings[activeCardIdx]!.subtitle}
                        onChange={(e) =>
                          areaEditor.updateLocal((p) => {
                            const next = [...p.offerings];
                            next[activeCardIdx] = {
                              ...next[activeCardIdx]!,
                              subtitle: e.target.value,
                            };
                            return { ...p, offerings: next };
                          })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </Card>

      <Modal
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        title={mode === "industry" ? "新建行业方案" : "新建业务部"}
        okText="创建草稿"
        confirmLoading={creating}
        onOk={() => void handleCreate()}
      >
        <div className={styles.fieldGroup}>
          <div className={styles.fieldLabelRow}>名称</div>
          <Input
            placeholder="例如：Semiconductors"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
        </div>
        <div className={styles.fieldGroup}>
          <div className={styles.fieldLabelRow}>一句话介绍（选填）</div>
          <Input
            value={newSubtitle}
            onChange={(e) => setNewSubtitle(e.target.value)}
          />
        </div>
        <Button
          type="text"
          className={styles.disclosureBtn}
          onClick={() => setShowCustomSlug((v) => !v)}
        >
          <SlidersIcon size={13} />
          <span>自定义网址路径（默认自动生成）</span>
        </Button>
        {showCustomSlug && (
          <div style={{ marginTop: 8 }}>
            <Input
              size="small"
              placeholder="例如：semiconductors"
              value={customSlug}
              onChange={(e) => setCustomSlug(e.target.value)}
            />
          </div>
        )}
      </Modal>

      <AssetPickerModal
        open={picker.open}
        kind="image"
        defaultPreset={picker.preset}
        onCancel={() => setPicker((p) => ({ ...p, open: false }))}
        onSelect={(url) => picker.onPick(url)}
      />
    </div>
  );
}
