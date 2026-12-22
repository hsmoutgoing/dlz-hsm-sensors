"use client";

import { Button, Card, ColorPicker, Input, Segmented, Select, Tooltip } from "antd";
import { contactLabels, defaultContact, type ContactSettings } from "@/lib/cms/site-settings";
import { useState } from "react";
import { useAdminLeave } from "@/components/admin-workspace";
import {
  DEFAULT_CMS_THEME,
  type CmsActor,
  type CmsChromeFooterPayload,
  type CmsChromeHeaderPayload,
  type CmsDocumentDetail,
  type CmsThemePayload,
} from "@/lib/cms/types";
import styles from "../cms.module.css";
import desk from "../../desk.module.css";
import { AssetPickerModal } from "./asset-picker-modal";
import {
  ChevronDownIcon,
  ExternalIcon,
  RefreshIcon,
  SlidersIcon,
} from "./cms-icons";
import { MediaSlotPicker } from "./media-slot-picker";
import { useCmsDocument } from "./use-cms-document";
import { WorkflowBar } from "./workflow-bar";

type ChromeTab = "chrome:theme" | "chrome:header" | "chrome:footer";

const THEME_PRESETS: { name: string; swatch: string; patch: Partial<CmsThemePayload> }[] = [
  {
    name: "HSM 工业蓝",
    swatch: "#0062ff",
    patch: { ...DEFAULT_CMS_THEME },
  },
  {
    name: "深海青蓝",
    swatch: "#0284c7",
    patch: {
      accent: "#0284c7",
      accentHover: "#0369a1",
      accentSoft: "#e0f2fe",
      gradientStart: "#06b6d4",
      gradientEnd: "#0284c7",
    },
  },
  {
    name: "沉稳碳灰",
    swatch: "#1f2937",
    patch: {
      accent: "#1f2937",
      accentHover: "#111827",
      accentSoft: "#f3f4f6",
      gradientStart: "#4b5563",
      gradientEnd: "#1f2937",
    },
  },
];

export function ChromeEditor({ actor, initialKey }: { actor: CmsActor; initialKey?: string }) {
  const confirmLeave = useAdminLeave();
  const [activeDoc, setActiveDoc] = useState<ChromeTab>(initialKey === "chrome:header" || initialKey === "chrome:footer" ? initialKey : "chrome:theme");
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);
  const [showAdvancedColors, setShowAdvancedColors] = useState(false);
  const [activeCatIdx, setActiveCatIdx] = useState(0);
  const [activeColIdx, setActiveColIdx] = useState(0);

  const themeHook = useCmsDocument<CmsThemePayload>(
    activeDoc === "chrome:theme" ? "chrome:theme" : null,
  );
  const headerHook = useCmsDocument<CmsChromeHeaderPayload>(
    activeDoc === "chrome:header" ? "chrome:header" : null,
  );
  const footerHook = useCmsDocument<CmsChromeFooterPayload>(
    activeDoc === "chrome:footer" ? "chrome:footer" : null,
  );

  const current =
    activeDoc === "chrome:theme"
      ? themeHook
      : activeDoc === "chrome:header"
        ? headerHook
        : footerHook;

  const activeRev =
    current.doc?.submitted?.id ??
    current.doc?.draft?.id ??
    current.doc?.published?.id ??
    "";
  const previewSrc = `/admin/cms/preview?docKey=${encodeURIComponent(activeDoc)}&rev=${encodeURIComponent(activeRev)}&v=${current.previewNonce}`;
  const locked = Boolean(current.doc?.submitted);

  return (
    <div className={styles.splitGrid}>
      <Card key={activeDoc} size="small" className={`${styles.surface} ${desk.pageChange}`}>
        <Segmented
          block
          value={activeDoc}
          onChange={(v) => { if (v !== activeDoc && confirmLeave()) setActiveDoc(v as ChromeTab); }}
          options={[
            { label: "品牌与联系", value: "chrome:theme" },
            { label: "顶部导航", value: "chrome:header" },
            { label: "网站页脚", value: "chrome:footer" },
          ]}
        />

        {current.loading || !current.doc || !current.value ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingTop: 8 }}>
            <div className={styles.skeletonBar} style={{ width: "100%", height: 52 }} />
            <div className={styles.skeletonBar} style={{ width: "100%", height: 38 }} />
            <div className={styles.skeletonBar} style={{ width: "80%", height: 88 }} />
          </div>
        ) : (
          <>
            <WorkflowBar
              doc={current.doc}
              actor={actor}
              diff={current.diff}
              dirty={current.dirty}
              busy={current.busy}
              lastPurgeNote={current.lastPurgeNote}
              onSaveDraft={async () =>
                current.runCommand(
                  {
                    action: "save",
                    expectedHead: current.doc!.head,
                    payload: current.value as unknown as Record<string, unknown>,
                    note: `更新${activeDoc === "chrome:theme" ? "品牌外观" : activeDoc === "chrome:header" ? "顶部导航" : "页脚"}`,
                  },
                  "草稿已保存",
                )
              }
              onDiscardDraft={async () => {
                if (!current.doc?.draft) return;
                await current.runCommand(
                  {
                    action: "discard-draft",
                    expectedHead: current.doc.head,
                    expectedDraft: current.doc.draft.id,
                  },
                  "已恢复线上版本",
                );
              }}
              onSubmitReview={async (freshDoc) => {
                await current.runCommand(
                  { action: "submit", expectedHead: freshDoc?.head ?? current.doc!.head },
                  "已提交审核",
                );
              }}
              onPublish={async (directFromDraft, freshDoc?: CmsDocumentDetail) => {
                const target = freshDoc ?? current.doc!;
                await current.runCommand(
                  {
                    action: "publish",
                    expectedHead: target.head,
                    expectedSubmission: target.submitted?.id,
                    directFromDraft,
                  },
                  "全站外观已发布生效",
                );
              }}
              onReject={async (reason) => {
                if (!current.doc?.submitted) return;
                await current.runCommand(
                  {
                    action: "reject",
                    expectedHead: current.doc.head,
                    expectedSubmission: current.doc.submitted.id,
                    reason,
                  },
                  "已退回草稿",
                );
              }}
              onRollback={async (revisionId) => {
                await current.runCommand(
                  { action: "rollback", expectedHead: current.doc!.head, revisionId },
                  "已恢复历史版本",
                );
              }}
            />

            {/* 1. Theme & Brand */}
            {activeDoc === "chrome:theme" && themeHook.value && (
              <div>
                <div
                  className={styles.themeBanner}
                  style={{
                    background: `linear-gradient(90deg, ${themeHook.value.gradientStart} 0%, ${themeHook.value.gradientEnd} 55%, ${themeHook.value.accent} 100%)`,
                    marginBottom: 18,
                  }}
                >
                  <span>{themeHook.value.brandName}</span>
                  <span style={{ fontSize: 12, opacity: 0.9 }}>全站主色预览</span>
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>快速切换配色</div>
                  <div className={styles.swatchRow}>
                    {THEME_PRESETS.map((preset) => (
                      <Button
                        key={preset.name}
                        type="default"
                        disabled={locked}
                        className={styles.swatchChip}
                        onClick={() =>
                          themeHook.updateLocal((p) => ({ ...p, ...preset.patch }))
                        }
                      >
                        <span
                          className={styles.swatchDot}
                          style={{ background: preset.swatch }}
                        />
                        <span>{preset.name}</span>
                      </Button>
                    ))}
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabelRow} htmlFor="cms-brand-name">品牌名称</label>
                  <Input
                    id="cms-brand-name"
                    disabled={locked}
                    value={themeHook.value.brandName}
                    onChange={(event) => {
                      const brandName = event.target.value;
                      themeHook.updateLocal((theme) => ({ ...theme, brandName }));
                    }}
                  />
                </div>

                <MediaSlotPicker
                  label="品牌标志 Logo"
                  value={themeHook.value.logoSrc}
                  kind="image"
                  aspect="logo"
                  disabled={locked}
                  onChange={(url) =>
                    themeHook.updateLocal((p) => ({ ...p, logoSrc: url }))
                  }
                  onPickFromLibrary={() => setLogoPickerOpen(true)}
                />

                <div className={styles.twoCol}>
                  {(Object.keys(contactLabels) as (keyof ContactSettings)[]).map(key => (
                    <label className={styles.fieldGroup} key={key}>
                      <span className={styles.fieldLabelRow}>{contactLabels[key]}</span>
                      <Input disabled={locked} value={(themeHook.value?.contactSettings ?? defaultContact)[key]}
                        onChange={event => {
                          const value = event.target.value;
                          themeHook.updateLocal(theme => ({
                            ...theme, contactSettings: { ...defaultContact, ...theme.contactSettings, [key]: value },
                          }));
                        }} />
                    </label>
                  ))}
                </div>
                <Button
                  type="text"
                  className={styles.disclosureBtn}
                  onClick={() => setShowAdvancedColors((v) => !v)}
                >
                  <SlidersIcon size={14} />
                  <span>自定义细节色值</span>
                  <ChevronDownIcon
                    size={13}
                    style={{
                      transform: showAdvancedColors ? "rotate(180deg)" : "none",
                      transition: "transform 160ms ease",
                    }}
                  />
                </Button>

                {showAdvancedColors && (
                  <div className={styles.disclosureBody}>
                    <div className={styles.colorGrid}>
                      {(
                        [
                          ["accent", "主按钮色"],
                          ["accentHover", "悬停深色"],
                          ["accentSoft", "浅色高亮"],
                          ["gradientStart", "渐变起点"],
                          ["gradientEnd", "渐变终点"],
                          ["heroDarkBg", "深色底色"],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key} className={styles.fieldGroup}>
                          <div className={styles.fieldLabelRow}>{label}</div>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <ColorPicker
                              disabled={locked}
                              value={themeHook.value![key]}
                              onChange={(_, hex) => themeHook.updateLocal((theme) => ({ ...theme, [key]: hex }))}
                              disabledAlpha
                            />
                            <Input
                              size="small"
                              disabled={locked}
                              value={themeHook.value![key]}
                              onChange={({ target: { value } }) =>
                                themeHook.updateLocal((p) => ({
                                  ...p,
                                  [key]: value,
                                }))
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. Header & Mega Menu */}
            {activeDoc === "chrome:header" && headerHook.value && (
              <div>
                <div className={styles.twoCol}>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>导航入口按钮</div>
                    <Input
                      disabled={locked}
                      value={headerHook.value.exploreLabel}
                      onChange={({ target: { value } }) =>
                        headerHook.updateLocal((p) => ({
                          ...p,
                          exploreLabel: value,
                        }))
                      }
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>搜索提示语</div>
                    <Input
                      disabled={locked}
                      value={headerHook.value.search.placeholder}
                      onChange={({ target: { value } }) =>
                        headerHook.updateLocal((p) => ({
                          ...p,
                          search: { ...p.search, placeholder: value },
                        }))
                      }
                    />
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>热门搜索词（逗号分隔）</div>
                  <Select
                    mode="tags"
                    aria-label="热门搜索词"
                    disabled={locked}
                    value={[...headerHook.value.search.popularSearches]}
                    tokenSeparators={[",", "，"]}
                    maxCount={12}
                    style={{ width: "100%" }}
                    onChange={(popularSearches: string[]) => headerHook.updateLocal((header) => ({
                      ...header, search: { ...header.search, popularSearches },
                    }))}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>展开菜单分组</div>
                  <div className={styles.itemStrip}>
                    {headerHook.value.megaMenuCategories.map((cat, idx) => (
                      <Button
                        key={cat.id}
                        type="default"
                        className={`${styles.itemPill} ${styles.itemPillNoThumb} ${
                          idx === activeCatIdx ? styles.itemPillActive : ""
                        }`}
                        onClick={() => setActiveCatIdx(idx)}
                      >
                        {cat.label}
                      </Button>
                    ))}
                  </div>
                </div>

                {headerHook.value.megaMenuCategories[activeCatIdx] && (
                  <>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>分组名称</div>
                      <Input
                        disabled={locked}
                        value={headerHook.value.megaMenuCategories[activeCatIdx]!.label}
                        onChange={({ target: { value } }) =>
                          headerHook.updateLocal((p) => {
                            const next = [...p.megaMenuCategories];
                            next[activeCatIdx] = {
                              ...next[activeCatIdx]!,
                              label: value,
                            };
                            return { ...p, megaMenuCategories: next };
                          })
                        }
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>分组简介</div>
                      <Input.TextArea
                        rows={2}
                        disabled={locked}
                        value={headerHook.value.megaMenuCategories[activeCatIdx]!.lead}
                        onChange={({ target: { value } }) =>
                          headerHook.updateLocal((p) => {
                            const next = [...p.megaMenuCategories];
                            next[activeCatIdx] = {
                              ...next[activeCatIdx]!,
                              lead: value,
                            };
                            return { ...p, megaMenuCategories: next };
                          })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 3. Footer */}
            {activeDoc === "chrome:footer" && footerHook.value && (
              <div>
                <div className={styles.twoCol}>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>底部口号（第一行）</div>
                    <Input
                      disabled={locked}
                      value={footerHook.value.sloganLines[0]}
                      onChange={({ target: { value } }) =>
                        footerHook.updateLocal((p) => ({
                          ...p,
                          sloganLines: [value, p.sloganLines[1]],
                        }))
                      }
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>底部口号（第二行）</div>
                    <Input
                      disabled={locked}
                      value={footerHook.value.sloganLines[1]}
                      onChange={({ target: { value } }) =>
                        footerHook.updateLocal((p) => ({
                          ...p,
                          sloganLines: [p.sloganLines[0], value],
                        }))
                      }
                    />
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>版权信息</div>
                  <Input
                    disabled={locked}
                    value={footerHook.value.copyright}
                    onChange={({ target: { value } }) =>
                      footerHook.updateLocal((p) => ({
                        ...p,
                        copyright: value,
                      }))
                    }
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>社交链接（留空隐藏）</div>
                  {footerHook.value.socials.map(item => (
                    <label key={item.id} className={styles.fieldGroup}>
                      {item.label}
                      <Input disabled={locked} placeholder="https://" value={item.href.startsWith("#") || item.href === "/new/contact" ? "" : item.href}
                        onChange={event => {
                          const href = event.target.value.trim();
                          footerHook.updateLocal(footer => ({
                            ...footer, socials: footer.socials.map(link => link.id === item.id ? { ...link, href } : link),
                          }));
                        }} />
                    </label>
                  ))}
                </div>
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>页脚栏目名称</div>
                  <div className={styles.itemStrip}>
                    {footerHook.value.columns.map((col, idx) => (
                      <Button
                        key={`${col.title}-${idx}`}
                        type="default"
                        className={`${styles.itemPill} ${styles.itemPillNoThumb} ${
                          idx === activeColIdx ? styles.itemPillActive : ""
                        }`}
                        onClick={() => setActiveColIdx(idx)}
                      >
                        {col.title}
                      </Button>
                    ))}
                  </div>
                  {footerHook.value.columns[activeColIdx] && (
                    <Input
                      disabled={locked}
                      value={footerHook.value.columns[activeColIdx]!.title}
                      onChange={({ target: { value } }) =>
                        footerHook.updateLocal((p) => {
                          const next = [...p.columns];
                          next[activeColIdx] = {
                            ...next[activeColIdx]!,
                            title: value,
                          };
                          return { ...p, columns: next };
                        })
                      }
                    />
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Right Live Preview */}
      <div className={styles.previewCol}>
        <div className={styles.previewHeader}>
          <span className={styles.previewTitle}>实时预览</span>
          <div style={{ display: "inline-flex", gap: 2 }}>
            <Tooltip title="刷新预览">
              <Button
                type="text"
                className={styles.iconGhostBtn}
                onClick={current.bumpPreview}
                aria-label="刷新预览"
              >
                <RefreshIcon size={15} />
              </Button>
            </Tooltip>
            <Tooltip title="新窗口打开">
              <a
                href={previewSrc}
                target="_blank"
                rel="noreferrer"
                className={styles.iconGhostBtn}
                aria-label="新窗口打开"
              >
                <ExternalIcon size={15} />
              </a>
            </Tooltip>
          </div>
        </div>
        <div className={styles.previewStage}>
          <iframe
            key={previewSrc}
            src={previewSrc}
            title="外观实时预览"
            className={styles.previewFrame}
            style={{ width: "100%" }}
          />
        </div>
      </div>

      <AssetPickerModal
        open={logoPickerOpen}
        kind="image"
        defaultPreset="original"
        onCancel={() => setLogoPickerOpen(false)}
        onSelect={(url) =>
          themeHook.updateLocal((p) => ({ ...p, logoSrc: url }))
        }
      />
    </div>
  );
}
