"use client";

import {
  App,
  Card,
  Button,
  Empty,
  Input,
  InputNumber,
  Modal,
  Segmented,
  Select,
  Space,
  Switch,
  Tooltip,
} from "antd";
import { useCallback, useEffect, useState } from "react";
import type {
  CmsActor,
  CmsArticleChannel,
  CmsArticlePayload,
  CmsDocumentDetail,
  CmsDocumentSummary,
} from "@/lib/cms/types";
import styles from "../cms.module.css";
import desk from "../../desk.module.css";
import { AssetPickerModal } from "./asset-picker-modal";
import {
  ChevronDownIcon,
  ExternalIcon,
  PlusIcon,
  SlidersIcon,
} from "./cms-icons";
import { MediaSlotPicker } from "./media-slot-picker";
import { DownloadEditor } from "./download-editor";
import { useCmsDocument } from "./use-cms-document";
import { WorkflowBar } from "./workflow-bar";
import { useAdminLeave } from "@/components/admin-workspace";

const CHANNEL_OPTIONS: { label: string; value: CmsArticleChannel }[] = [
  { label: "客户故事", value: "story" },
  { label: "集团新闻", value: "press_group" },
  { label: "技术通稿", value: "press_trade" },
  { label: "临时公告", value: "press_adhoc" },
];

function slugifyTitle(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  if (ascii.length >= 3) return ascii;
  return `post-${Date.now().toString(36)}`;
}

export function NewsroomManager({ actor, initialKey }: { actor: CmsActor; initialKey?: string }) {
  const { message } = App.useApp();
  const confirmLeave = useAdminLeave();
  const [listLoading, setListLoading] = useState(true);
  const [articles, setArticles] = useState<CmsDocumentSummary[]>([]);
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(initialKey ?? null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [newChannel, setNewChannel] = useState<CmsArticleChannel>("press_group");
  const [newTitle, setNewTitle] = useState("");
  const [newExcerpt, setNewExcerpt] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [showCustomSlug, setShowCustomSlug] = useState(false);

  const loadList = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await fetch("/admin/cms/api/documents?docType=article", {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        documents?: CmsDocumentSummary[];
      };
      const rows = json.documents ?? [];
      setArticles(rows);
      setSelectedKey((prev) => prev && rows.some(item => item.docKey === prev) ? prev : rows[0]?.docKey ?? null);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const editor = useCmsDocument<CmsArticlePayload>(selectedKey);

  const filtered = articles.filter((a) => {
    if (channelFilter === "all") return true;
    if (channelFilter === "story") return a.docKey.startsWith("article:story:");
    return a.docKey.startsWith("article:press:");
  });

  async function handleCreate() {
    if (!newTitle.trim()) {
      message.warning("请先填写文章标题");
      return;
    }
    const cleanSlug = (customSlug.trim() || slugifyTitle(newTitle))
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");
    setCreating(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const payload: CmsArticlePayload = {
        channel: newChannel,
        slug: cleanSlug || `post-${Date.now().toString(36)}`,
        categoryLabel:
          newChannel === "story"
            ? "INNOVATION"
            : newChannel === "press_trade"
              ? "TRADE PRESS RELEASE"
              : newChannel === "press_adhoc"
                ? "AD-HOC ANNOUNCEMENT"
                : "GROUP PRESS RELEASE",
        title: newTitle.trim(),
        dateLabel: today,
        dateIso: today,
        location: "Xiamen / Global",
        readTime: newChannel === "story" ? "4min" : undefined,
        excerpt: newExcerpt.trim() || newTitle.trim(),
        imageSrc:
          "https://media-d.global.abb/is/image/abbc/AdobeStock_487014222:16x9-L",
        imageAlt: newTitle.trim(),
        highlights: [newExcerpt.trim() || "Key engineering milestone achieved."],
        paragraphs: [
          newExcerpt.trim() || "Detailed article content managed in HSM CMS.",
        ],
        downloads: [],
        featuredOnHome: true,
        featuredRank: 1,
      };

      const res = await fetch("/admin/cms/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload, note: "新建文章草稿" }),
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
      setNewTitle("");
      setNewExcerpt("");
      setCustomSlug("");
      setShowCustomSlug(false);
      await loadList();
      setSelectedKey(json.document.docKey);
    } finally {
      setCreating(false);
    }
  }

  const locked = Boolean(editor.doc?.submitted);
  const activeRev =
    editor.doc?.submitted?.id ??
    editor.doc?.draft?.id ??
    editor.doc?.published?.id ??
    "";
  const previewSrc = selectedKey
    ? `/admin/cms/preview?docKey=${encodeURIComponent(selectedKey)}&rev=${encodeURIComponent(activeRev)}&v=${editor.previewNonce}`
    : "";

  return (
    <div className={styles.directorySplit}>
      {/* Left Calm Article List */}
      <Card size="small" className={styles.listPanel}>
        <div className={styles.listToolbar}>
          <Segmented
            size="small"
            value={channelFilter}
            onChange={(v) => setChannelFilter(String(v))}
            style={{ flex: 1 }}
            options={[
              { label: "全部", value: "all" },
              { label: "新闻", value: "press" },
              { label: "故事", value: "story" },
            ]}
          />
          <Tooltip title="写新文章">
            <Button
              type="primary"
              size="small"
              icon={<PlusIcon size={14} />}
              onClick={() => { if (confirmLeave()) setCreateOpen(true); }}
            >
              新建
            </Button>
          </Tooltip>
        </div>

        {listLoading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className={styles.skeletonBar} style={{ height: 48 }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无文章" />
        ) : (
          <div className={styles.listScroll}>
            {filtered.map((item) => {
              const isStory = item.docKey.startsWith("article:story:");
              const active = item.docKey === selectedKey;
              return (
                <Button
                  key={item.docKey}
                  type="text"
                  className={`${styles.listRow} ${active ? styles.listRowActive : ""}`}
                  onClick={() => { if (selectedKey !== item.docKey && confirmLeave()) setSelectedKey(item.docKey); }}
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
                    <span>{isStory ? "故事" : "新闻"}</span>
                    {!item.listed && item.workflow === "approved" && <span>· 已下架</span>}
                    {item.featuredRank !== null && <span>· 首页推荐</span>}
                  </div>
                </Button>
              );
            })}
          </div>
        )}
      </Card>

      {/* Right Distraction-Free Writing Surface */}
      <Card key={selectedKey} size="small" className={`${styles.surface} ${desk.pageChange}`}>
        {editor.loading || !editor.doc || !editor.value ? (
          selectedKey ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className={styles.skeletonBar} style={{ width: "40%" }} />
              <div className={styles.skeletonBar} style={{ width: "100%", height: 156 }} />
              <div className={styles.skeletonBar} style={{ width: "80%", height: 44 }} />
              <div className={styles.skeletonBar} style={{ width: "100%", height: 180 }} />
            </div>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="从左侧选择一篇文章" />
          )
        ) : (
          <>
            <WorkflowBar
              doc={editor.doc}
              onListingChange={async listed => {
                await editor.runCommand({ action: listed ? "list" : "unlist", expectedHead: editor.doc!.head },
                  listed ? "已重新上架" : "已下架");
                await loadList();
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
                    title: editor.value!.title,
                    featuredRank: editor.value!.featuredOnHome
                      ? editor.value!.featuredRank ?? 1
                      : null,
                    note: "编辑文章",
                  },
                  "草稿已保存",
                );
                await loadList();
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
                await loadList();
              }}
              onSubmitReview={async (freshDoc) => {
                await editor.runCommand(
                  { action: "submit", expectedHead: freshDoc?.head ?? editor.doc!.head },
                  "已提交审核",
                );
                await loadList();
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
                  "文章已发布上线",
                );
                await loadList();
              }}
              onSchedule={async (scheduledAt) => {
                await editor.runCommand(
                  { action: "schedule", expectedHead: editor.doc!.head, scheduledAt },
                  scheduledAt ? "已设置定时发布" : "已取消定时",
                );
                await loadList();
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
                await loadList();
              }}
              onRollback={async (revisionId) => {
                await editor.runCommand(
                  { action: "rollback", expectedHead: editor.doc!.head, revisionId },
                  "已恢复历史版本",
                );
                await loadList();
              }}
            />

            <MediaSlotPicker
              label="封面头图"
              value={editor.value.imageSrc}
              kind="image"
              aspect="16/9"
              disabled={locked}
              onChange={(url) =>
                editor.updateLocal((p) => ({ ...p, imageSrc: url }))
              }
              onPickFromLibrary={() => setPickerOpen(true)}
            />

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>
                <span>文章标题</span>
                {previewSrc && (
                  <Tooltip title="在新窗口预览本文">
                    <a
                      href={previewSrc}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.iconGhostBtn}
                      aria-label="预览文章"
                    >
                      <ExternalIcon size={14} />
                    </a>
                  </Tooltip>
                )}
              </div>
              <Input
                className={styles.titleInputLarge}
                disabled={locked}
                value={editor.value.title}
                placeholder="输入文章标题..."
                onChange={(e) =>
                  editor.updateLocal((p) => ({ ...p, title: e.target.value }))
                }
              />
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>摘要</div>
              <Input.TextArea
                rows={2}
                disabled={locked}
                value={editor.value.excerpt}
                placeholder="一两句话概括核心内容..."
                onChange={(e) =>
                  editor.updateLocal((p) => ({ ...p, excerpt: e.target.value }))
                }
              />
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>正文（空行分段）</div>
              <Input.TextArea
                rows={9}
                disabled={locked}
                value={editor.value.paragraphs.join("\n\n")}
                onChange={(e) =>
                  editor.updateLocal((p) => ({
                    ...p,
                    paragraphs: e.target.value
                      .split(/\n{2,}/)
                      .map((l) => l.trim())
                      .filter(Boolean),
                  }))
                }
              />
            </div>

            {/* Progressive Disclosure: Article Metadata & Home Feed */}
            <div>
              <Button
                type="text"
                className={styles.disclosureBtn}
                onClick={() => setShowSettings((v) => !v)}
              >
                <SlidersIcon size={14} />
                <span>文章属性、亮点与首页推荐</span>
                <ChevronDownIcon
                  size={13}
                  style={{
                    transform: showSettings ? "rotate(180deg)" : "none",
                    transition: "transform 160ms ease",
                  }}
                />
              </Button>

              {showSettings && (
                <div className={styles.disclosureBody}>
                  <div className={styles.twoCol}>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>类型</div>
                      <Select
                        disabled={locked}
                        value={editor.value.channel}
                        options={CHANNEL_OPTIONS}
                        onChange={(v) =>
                          editor.updateLocal((p) => ({ ...p, channel: v }))
                        }
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>发布日期</div>
                      <Input
                        disabled={locked}
                        value={editor.value.dateIso}
                        onChange={(e) =>
                          editor.updateLocal((p) => ({
                            ...p,
                            dateIso: e.target.value,
                            dateLabel: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  {editor.value.channel !== "story" && <DownloadEditor product={false} disabled={locked} items={editor.value.downloads}
                    onChange={downloads => editor.updateLocal(payload => ({ ...payload, downloads }))} />}

                  <div className={styles.twoCol}>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>顶部标签</div>
                      <Input
                        disabled={locked}
                        value={editor.value.categoryLabel}
                        onChange={(e) =>
                          editor.updateLocal((p) => ({
                            ...p,
                            categoryLabel: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>首页展示</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, height: 38 }}>
                        <Switch
                          disabled={locked}
                          checked={Boolean(editor.value.featuredOnHome)}
                          onChange={(checked) =>
                            editor.updateLocal((p) => ({
                              ...p,
                              featuredOnHome: checked,
                              featuredRank: checked ? p.featuredRank ?? 1 : null,
                            }))
                          }
                        />
                        {editor.value.featuredOnHome && (
                          <Space size={6}>
                            <span style={{ fontSize: 12.5, color: "#5b6472" }}>顺序</span>
                            <InputNumber
                              size="small"
                              min={1}
                              max={99}
                              disabled={locked}
                              value={editor.value.featuredRank ?? 1}
                              onChange={(v) =>
                                editor.updateLocal((p) => ({
                                  ...p,
                                  featuredRank: typeof v === "number" ? v : 1,
                                }))
                              }
                            />
                          </Space>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>核心亮点（每行一条）</div>
                    <Input.TextArea
                      rows={3}
                      disabled={locked}
                      value={editor.value.highlights.join("\n")}
                      onChange={(e) =>
                        editor.updateLocal((p) => ({
                          ...p,
                          highlights: e.target.value
                            .split("\n")
                            .map((l) => l.trim())
                            .filter(Boolean),
                        }))
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </Card>

      {/* Zero-Friction New Article Modal (auto-generates slug!) */}
      <Modal
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        title="新建文章"
        okText="创建草稿"
        confirmLoading={creating}
        onOk={() => void handleCreate()}
      >
        <div className={styles.fieldGroup}>
          <div className={styles.fieldLabelRow}>类型</div>
          <Select
            value={newChannel}
            options={CHANNEL_OPTIONS}
            onChange={setNewChannel}
            style={{ width: "100%" }}
          />
        </div>
        <div className={styles.fieldGroup}>
          <div className={styles.fieldLabelRow}>标题</div>
          <Input
            placeholder="输入文章标题..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
        </div>
        <div className={styles.fieldGroup}>
          <div className={styles.fieldLabelRow}>摘要（选填）</div>
          <Input.TextArea
            rows={2}
            placeholder="一句话简介..."
            value={newExcerpt}
            onChange={(e) => setNewExcerpt(e.target.value)}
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
              placeholder="例如：hsm-smart-sensor-2026"
              value={customSlug}
              onChange={(e) => setCustomSlug(e.target.value)}
            />
          </div>
        )}
      </Modal>

      <AssetPickerModal
        open={pickerOpen}
        kind="image"
        defaultPreset="16x9-L"
        onCancel={() => setPickerOpen(false)}
        onSelect={(url, asset) =>
          editor.updateLocal((p) => ({
            ...p,
            imageSrc: url,
            imageAlt: asset.altDefault || p.imageAlt,
            imageAssetId: asset.id,
          }))
        }
      />
    </div>
  );
}
