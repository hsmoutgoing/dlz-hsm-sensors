"use client";

import { Button, Card, Input, Segmented, Tooltip } from "antd";
import { useState } from "react";
import type { CmsFieldDiff } from "@/lib/cms/diff";
import type {
  CmsActor,
  CmsAssetKind,
  CmsDocumentDetail,
  CmsHomePagePayload,
  CmsImagePreset,
} from "@/lib/cms/types";
import styles from "../cms.module.css";
import { AssetPickerModal } from "./asset-picker-modal";
import {
  ChevronDownIcon,
  ExternalIcon,
  EyeIcon,
  EyeOffIcon,
  MonitorIcon,
  PhoneIcon,
  RefreshIcon,
  SlidersIcon,
  TabletIcon,
} from "./cms-icons";
import { MediaSlotPicker } from "./media-slot-picker";
import { useCmsDocument } from "./use-cms-document";
import { WorkflowBar } from "./workflow-bar";
import { FeaturedProductsEditor } from "./featured-products-editor";

type ViewportMode = "desktop" | "tablet" | "mobile";
type SectionKey =
  | "hero"
  | "featuredProducts"
  | "industries"
  | "highlights"
  | "stories"
  | "news"
  | "technology"
  | "contact";

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "hero", label: "顶部横幅" },
  { key: "featuredProducts", label: "产品页 · 主推与分类" },
  { key: "industries", label: "行业轮播" },
  { key: "highlights", label: "核心业务" },
  { key: "stories", label: "产品页 · 工程案例" },
  { key: "news", label: "最新动态" },
  { key: "technology", label: "旗舰技术" },
  { key: "contact", label: "底部引导" },
];

function CharHint({ value, max }: { value: string; max: number }) {
  const over = value.length > max;
  return (
    <span className={`${styles.charHint} ${over ? styles.charWarn : ""}`}>
      {value.length}/{max}
    </span>
  );
}

export function HomeComposer({
  actor,
  initialDoc,
  initialDiff,
}: {
  actor: CmsActor;
  initialDoc?: CmsDocumentDetail | null;
  initialDiff?: CmsFieldDiff[];
}) {
  const {
    doc,
    diff,
    value,
    dirty,
    loading,
    busy,
    previewNonce,
    lastPurgeNote,
    updateLocal,
    runCommand,
    bumpPreview,
  } = useCmsDocument<CmsHomePagePayload>("page:home", initialDoc, initialDiff);

  const [section, setSection] = useState<SectionKey>("hero");
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [activeIndustryIdx, setActiveIndustryIdx] = useState(0);
  const [activeHighlightIdx, setActiveHighlightIdx] = useState(0);
  const [activeTechIdx, setActiveTechIdx] = useState(0);
  const [activeContactIdx, setActiveContactIdx] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [pickerState, setPickerState] = useState<{
    open: boolean;
    kind: CmsAssetKind;
    preset: CmsImagePreset;
    onPick: (url: string) => void;
  }>({
    open: false,
    kind: "image",
    preset: "16x9-L",
    onPick: () => undefined,
  });

  if (loading || !doc || !value) {
    return (
      <div className={styles.splitGrid}>
        <div className={styles.skeletonCard}>
          <div className={styles.skeletonBar} style={{ width: "45%" }} />
          <div className={styles.skeletonBar} style={{ width: "100%", height: 38 }} />
          <div className={styles.skeletonBar} style={{ width: "100%", height: 150 }} />
          <div className={styles.skeletonBar} style={{ width: "80%", height: 38 }} />
        </div>
        <div className={styles.skeletonCard} style={{ minHeight: 580 }}>
          <div className={styles.skeletonBar} style={{ width: "35%" }} />
          <div className={styles.skeletonBar} style={{ width: "100%", height: 480 }} />
        </div>
      </div>
    );
  }

  const locked = Boolean(doc.submitted);
  const hiddenSet = new Set(value.hiddenBlocks ?? []);
  const activePreviewRev =
    doc.submitted?.id ?? doc.draft?.id ?? doc.published?.id ?? "";
  const productPreview = section === 'featuredProducts' || section === 'stories';
  const previewSrc = `/admin/cms/preview?docKey=page:home&rev=${encodeURIComponent(activePreviewRev)}&v=${previewNonce}${productPreview ? "&view=products" : ""}`;

  function toggleBlock(blockKey: string) {
    if (locked) return;
    updateLocal((prev) => {
      const next = new Set(prev.hiddenBlocks ?? []);
      if (next.has(blockKey)) next.delete(blockKey);
      else next.add(blockKey);
      return { ...prev, hiddenBlocks: Array.from(next) };
    });
  }

  function openPicker(
    kind: CmsAssetKind,
    preset: CmsImagePreset,
    onPick: (url: string) => void,
  ) {
    setPickerState({ open: true, kind, preset, onPick });
  }

  const curIndustry =
    value.industries.items[activeIndustryIdx] ?? value.industries.items[0];
  const curHighlight =
    value.highlights.items[activeHighlightIdx] ?? value.highlights.items[0];
  const curTech =
    value.technology.items[activeTechIdx] ?? value.technology.items[0];
  const curContact =
    value.contact.items[activeContactIdx] ?? value.contact.items[0];

  const frameWidth =
    viewport === "desktop" ? "100%" : viewport === "tablet" ? "768px" : "390px";

  return (
    <div className={styles.splitGrid}>
      {/* Left Focused Editorial Panel */}
      <Card size="small" className={styles.surface}>
        <WorkflowBar
          doc={doc}
          actor={actor}
          diff={diff}
          dirty={dirty}
          busy={busy}
          lastPurgeNote={lastPurgeNote}
          onSaveDraft={async () =>
            runCommand(
              {
                action: "save",
                expectedHead: doc.head,
                payload: value as unknown as Record<string, unknown>,
                note: "更新首页内容",
              },
              "草稿已保存",
            )
          }
          onDiscardDraft={async () => {
            if (!doc.draft) return;
            await runCommand(
              {
                action: "discard-draft",
                expectedHead: doc.head,
                expectedDraft: doc.draft.id,
              },
              "已恢复线上版本",
            );
          }}
          onSubmitReview={async (freshDoc) => {
            await runCommand({ action: "submit", expectedHead: freshDoc?.head ?? doc.head }, "已提交审核");
          }}
          onPublish={async (directFromDraft, freshDoc?: CmsDocumentDetail) => {
            const target = freshDoc ?? doc;
            await runCommand(
              {
                action: "publish",
                expectedHead: target.head,
                expectedSubmission: target.submitted?.id,
                directFromDraft,
              },
              "首页已发布上线",
            );
          }}
          onSchedule={async (scheduledAt) => {
            await runCommand(
              { action: "schedule", expectedHead: doc.head, scheduledAt },
              scheduledAt ? "定时上线已设置" : "已取消定时",
            );
          }}
          onReject={async (reason) => {
            if (!doc.submitted) return;
            await runCommand(
              {
                action: "reject",
                expectedHead: doc.head,
                expectedSubmission: doc.submitted.id,
                reason,
              },
              "已退回草稿",
            );
          }}
          onRollback={async (revisionId) => {
            await runCommand(
              { action: "rollback", expectedHead: doc.head, revisionId },
              "已恢复历史版本",
            );
          }}
        />

        {/* Visual Section Selector (focus ONE block at a time) */}
        <div className={styles.sectionRailList} role="tablist" aria-label="首页区块">
          {SECTIONS.map((sec) => {
            const isActive = section === sec.key;
            const isHidden = hiddenSet.has(sec.key);
            return (
              <div
                key={sec.key}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                className={`${styles.sectionChip} ${
                  isActive ? styles.sectionChipActive : ""
                } ${isHidden ? styles.sectionChipHidden : ""}`}
                onClick={() => {
                  setSection(sec.key);
                  setShowAdvanced(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSection(sec.key);
                    setShowAdvanced(false);
                  }
                }}
              >
                <span>{sec.label}</span>
                <Tooltip title={isHidden ? "点击显示该区块" : "点击隐藏该区块"}>
                  <Button
                    type="text"
                    className={styles.eyeToggleMini}
                    aria-label={isHidden ? `显示${sec.label}` : `隐藏${sec.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBlock(sec.key);
                    }}
                  >
                    {isHidden ? <EyeOffIcon size={13} /> : <EyeIcon size={13} />}
                  </Button>
                </Tooltip>
              </div>
            );
          })}
        </div>

        <hr className={styles.sectionDivider} />

        {section === "featuredProducts" && <FeaturedProductsEditor locked={locked} features={value.featuredProducts ?? []}
          categoryDisplay={value.catalogueCategories}
          onFeatures={featuredProducts => updateLocal(prev => ({ ...prev, featuredProducts }))}
          onCategories={catalogueCategories => updateLocal(prev => ({ ...prev, catalogueCategories }))}
          openMedia={(kind, pick) => openPicker(kind, "16x9-L", pick)} />}
        {section === "hero" && (
          <div>
            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>
                <span>主标题</span>
                <CharHint value={value.hero.headline} max={48} />
              </div>
              <Input
                disabled={locked}
                value={value.hero.headline}
                onChange={(e) =>
                  updateLocal((p) => ({
                    ...p,
                    hero: { ...p.hero, headline: e.target.value },
                  }))
                }
              />
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>
                <span>简介文案</span>
                <CharHint value={value.hero.subtitle} max={120} />
              </div>
              <Input.TextArea
                rows={3}
                disabled={locked}
                value={value.hero.subtitle}
                onChange={(e) =>
                  updateLocal((p) => ({
                    ...p,
                    hero: { ...p.hero, subtitle: e.target.value },
                  }))
                }
              />
            </div>

            <MediaSlotPicker
              label="封面背景图"
              value={value.hero.posterSrc}
              kind="image"
              aspect="16/9"
              disabled={locked}
              onChange={(url) =>
                updateLocal((p) => ({ ...p, hero: { ...p.hero, posterSrc: url } }))
              }
              onPickFromLibrary={() =>
                openPicker("image", "16x9-L", (url) =>
                  updateLocal((p) => ({ ...p, hero: { ...p.hero, posterSrc: url } })),
                )
              }
            />

            <Button
              type="text"
              className={styles.disclosureBtn}
              onClick={() => setShowAdvanced((v) => !v)}
            >
              <SlidersIcon size={14} />
              <span>背景视频、按钮与小标题</span>
              <ChevronDownIcon
                size={13}
                style={{
                  transform: showAdvanced ? "rotate(180deg)" : "none",
                  transition: "transform 160ms ease",
                }}
              />
            </Button>

            {showAdvanced && (
              <div className={styles.disclosureBody}>
                <MediaSlotPicker
                  label="背景视频（MP4）"
                  value={value.hero.videoSrc}
                  kind="video"
                  disabled={locked}
                  onChange={(url) =>
                    updateLocal((p) => ({ ...p, hero: { ...p.hero, videoSrc: url } }))
                  }
                  onPickFromLibrary={() =>
                    openPicker("video", "original", (url) =>
                      updateLocal((p) => ({ ...p, hero: { ...p.hero, videoSrc: url } })),
                    )
                  }
                />

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>顶部短标签</div>
                  <Input
                    disabled={locked}
                    value={value.hero.eyebrow}
                    onChange={(e) =>
                      updateLocal((p) => ({
                        ...p,
                        hero: { ...p.hero, eyebrow: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className={styles.twoCol}>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>按钮文字</div>
                    <Input
                      disabled={locked}
                      value={value.hero.cta.label}
                      onChange={(e) =>
                        updateLocal((p) => ({
                          ...p,
                          hero: { ...p.hero, cta: { ...p.hero.cta, label: e.target.value } },
                        }))
                      }
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>跳转地址</div>
                    <Input
                      disabled={locked}
                      value={value.hero.cta.href}
                      onChange={(e) =>
                        updateLocal((p) => ({
                          ...p,
                          hero: { ...p.hero, cta: { ...p.hero.cta, href: e.target.value } },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. Industries Carousel */}
        {section === "industries" && (
          <div>
            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>区块标题</div>
              <Input
                disabled={locked}
                value={value.industries.heading}
                onChange={(e) =>
                  updateLocal((p) => ({
                    ...p,
                    industries: { ...p.industries, heading: e.target.value },
                  }))
                }
              />
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>选择要修改的行业卡片</div>
              <div className={styles.itemStrip}>
                {value.industries.items.map((item, idx) => (
                  <Button
                    key={item.id}
                    type="default"
                    className={`${styles.itemPill} ${
                      idx === activeIndustryIdx ? styles.itemPillActive : ""
                    }`}
                    onClick={() => setActiveIndustryIdx(idx)}
                  >
                    <img
                      src={item.imageSrc}
                      alt=""
                      className={styles.itemPillThumb}
                      referrerPolicy="no-referrer"
                    />
                    <span>{item.title}</span>
                  </Button>
                ))}
              </div>
            </div>

            {curIndustry && (
              <>
                <MediaSlotPicker
                  label={`卡片配图 · ${curIndustry.title}`}
                  value={curIndustry.imageSrc}
                  kind="image"
                  aspect="3/4"
                  disabled={locked}
                  onChange={(url) =>
                    updateLocal((p) => {
                      const next = [...p.industries.items];
                      next[activeIndustryIdx] = { ...next[activeIndustryIdx]!, imageSrc: url };
                      return { ...p, industries: { ...p.industries, items: next } };
                    })
                  }
                  onPickFromLibrary={() =>
                    openPicker("image", "3x4-L", (url) =>
                      updateLocal((p) => {
                        const next = [...p.industries.items];
                        next[activeIndustryIdx] = { ...next[activeIndustryIdx]!, imageSrc: url };
                        return { ...p, industries: { ...p.industries, items: next } };
                      }),
                    )
                  }
                />

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>行业名称</div>
                  <Input
                    disabled={locked}
                    value={curIndustry.title}
                    onChange={(e) =>
                      updateLocal((p) => {
                        const next = [...p.industries.items];
                        next[activeIndustryIdx] = {
                          ...next[activeIndustryIdx]!,
                          title: e.target.value,
                        };
                        return { ...p, industries: { ...p.industries, items: next } };
                      })
                    }
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>一句话亮点</div>
                  <Input
                    disabled={locked}
                    value={curIndustry.subtitle}
                    onChange={(e) =>
                      updateLocal((p) => {
                        const next = [...p.industries.items];
                        next[activeIndustryIdx] = {
                          ...next[activeIndustryIdx]!,
                          subtitle: e.target.value,
                        };
                        return { ...p, industries: { ...p.industries, items: next } };
                      })
                    }
                  />
                </div>

                <Button
                  type="text"
                  className={styles.disclosureBtn}
                  onClick={() => setShowAdvanced((v) => !v)}
                >
                  <SlidersIcon size={14} />
                  <span>导语与跳转链接</span>
                </Button>
                {showAdvanced && (
                  <div className={styles.disclosureBody}>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>区块引导文案</div>
                      <Input.TextArea
                        rows={2}
                        disabled={locked}
                        value={value.industries.subtitle}
                        onChange={(e) =>
                          updateLocal((p) => ({
                            ...p,
                            industries: { ...p.industries, subtitle: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>卡片跳转地址</div>
                      <Input
                        disabled={locked}
                        value={curIndustry.href}
                        onChange={(e) =>
                          updateLocal((p) => {
                            const next = [...p.industries.items];
                            next[activeIndustryIdx] = {
                              ...next[activeIndustryIdx]!,
                              href: e.target.value,
                            };
                            return { ...p, industries: { ...p.industries, items: next } };
                          })
                        }
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 3. Business Areas Highlights */}
        {section === "highlights" && (
          <div>
            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>区块标题</div>
              <Input
                disabled={locked}
                value={value.highlights.heading}
                onChange={(e) =>
                  updateLocal((p) => ({
                    ...p,
                    highlights: { ...p.highlights, heading: e.target.value },
                  }))
                }
              />
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>选择业务板块</div>
              <div className={styles.itemStrip}>
                {value.highlights.items.map((item, idx) => (
                  <Button
                    key={item.id}
                    type="default"
                    className={`${styles.itemPill} ${
                      idx === activeHighlightIdx ? styles.itemPillActive : ""
                    }`}
                    onClick={() => setActiveHighlightIdx(idx)}
                  >
                    <img
                      src={item.imageSrc}
                      alt=""
                      className={styles.itemPillThumb}
                      referrerPolicy="no-referrer"
                    />
                    <span>{item.tabLabel}</span>
                  </Button>
                ))}
              </div>
            </div>

            {curHighlight && (
              <>
                <MediaSlotPicker
                  label={`背景视觉 · ${curHighlight.tabLabel}`}
                  value={curHighlight.imageSrc}
                  kind="image"
                  aspect="16/9"
                  disabled={locked}
                  onChange={(url) =>
                    updateLocal((p) => {
                      const next = [...p.highlights.items];
                      next[activeHighlightIdx] = { ...next[activeHighlightIdx]!, imageSrc: url };
                      return { ...p, highlights: { ...p.highlights, items: next } };
                    })
                  }
                  onPickFromLibrary={() =>
                    openPicker("image", "16x9-L", (url) =>
                      updateLocal((p) => {
                        const next = [...p.highlights.items];
                        next[activeHighlightIdx] = { ...next[activeHighlightIdx]!, imageSrc: url };
                        return { ...p, highlights: { ...p.highlights, items: next } };
                      }),
                    )
                  }
                />

                <div className={styles.twoCol}>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>切换标签</div>
                    <Input
                      disabled={locked}
                      value={curHighlight.tabLabel}
                      onChange={(e) =>
                        updateLocal((p) => {
                          const next = [...p.highlights.items];
                          next[activeHighlightIdx] = {
                            ...next[activeHighlightIdx]!,
                            tabLabel: e.target.value,
                          };
                          return { ...p, highlights: { ...p.highlights, items: next } };
                        })
                      }
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>卡片标题</div>
                    <Input
                      disabled={locked}
                      value={curHighlight.title}
                      onChange={(e) =>
                        updateLocal((p) => {
                          const next = [...p.highlights.items];
                          next[activeHighlightIdx] = {
                            ...next[activeHighlightIdx]!,
                            title: e.target.value,
                          };
                          return { ...p, highlights: { ...p.highlights, items: next } };
                        })
                      }
                    />
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>简短说明</div>
                  <Input.TextArea
                    rows={3}
                    disabled={locked}
                    value={curHighlight.description}
                    onChange={(e) =>
                      updateLocal((p) => {
                        const next = [...p.highlights.items];
                        next[activeHighlightIdx] = {
                          ...next[activeHighlightIdx]!,
                          description: e.target.value,
                        };
                        return { ...p, highlights: { ...p.highlights, items: next } };
                      })
                    }
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* 4. Stories */}
        {section === "stories" && (
          <div>
            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>内容来源</div>
              <Segmented
                block
                disabled={locked}
                value={value.stories.feedMode ?? "curated"}
                onChange={(v) =>
                  updateLocal((p) => ({
                    ...p,
                    stories: { ...p.stories, feedMode: v as "curated" | "auto" },
                  }))
                }
                options={[
                  { label: "自动同步新闻动态", value: "auto" },
                  { label: "手动固定头图故事", value: "curated" },
                ]}
              />
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>区块标题</div>
              <Input
                disabled={locked}
                value={value.stories.heading}
                onChange={(e) =>
                  updateLocal((p) => ({
                    ...p,
                    stories: { ...p.stories, heading: e.target.value },
                  }))
                }
              />
            </div>

            {value.stories.feedMode !== "auto" && (
              <>
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>头图故事标题</div>
                  <Input
                    disabled={locked}
                    value={value.stories.featured.title}
                    onChange={(e) =>
                      updateLocal((p) => ({
                        ...p,
                        stories: {
                          ...p.stories,
                          featured: { ...p.stories.featured, title: e.target.value },
                        },
                      }))
                    }
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>头图故事摘要</div>
                  <Input.TextArea
                    rows={3}
                    disabled={locked}
                    value={value.stories.featured.excerpt}
                    onChange={(e) =>
                      updateLocal((p) => ({
                        ...p,
                        stories: {
                          ...p.stories,
                          featured: { ...p.stories.featured, excerpt: e.target.value },
                        },
                      }))
                    }
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* 5. Latest News */}
        {section === "news" && (
          <div>
            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>内容来源</div>
              <Segmented
                block
                disabled={locked}
                value={value.news.feedMode ?? "curated"}
                onChange={(v) =>
                  updateLocal((p) => ({
                    ...p,
                    news: { ...p.news, feedMode: v as "curated" | "auto" },
                  }))
                }
                options={[
                  { label: "自动展示最新新闻稿", value: "auto" },
                  { label: "手动精选新闻", value: "curated" },
                ]}
              />
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>区块标题</div>
              <Input
                disabled={locked}
                value={value.news.heading}
                onChange={(e) =>
                  updateLocal((p) => ({
                    ...p,
                    news: { ...p.news, heading: e.target.value },
                  }))
                }
              />
            </div>
          </div>
        )}

        {/* 6. Flagship Technology */}
        {section === "technology" && (
          <div>
            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>区块标题</div>
              <Input
                disabled={locked}
                value={value.technology.heading}
                onChange={(e) =>
                  updateLocal((p) => ({
                    ...p,
                    technology: { ...p.technology, heading: e.target.value },
                  }))
                }
              />
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>选择技术亮点</div>
              <div className={styles.itemStrip}>
                {value.technology.items.map((item, idx) => (
                  <Button
                    key={item.id}
                    type="default"
                    className={`${styles.itemPill} ${
                      idx === activeTechIdx ? styles.itemPillActive : ""
                    }`}
                    onClick={() => setActiveTechIdx(idx)}
                  >
                    <img
                      src={item.imageSrc}
                      alt=""
                      className={styles.itemPillThumb}
                      referrerPolicy="no-referrer"
                    />
                    <span>{item.tabLabel}</span>
                  </Button>
                ))}
              </div>
            </div>

            {curTech && (
              <>
                <MediaSlotPicker
                  label={`展示配图 · ${curTech.tabLabel}`}
                  value={curTech.imageSrc}
                  kind="image"
                  aspect="16/9"
                  disabled={locked}
                  onChange={(url) =>
                    updateLocal((p) => {
                      const next = [...p.technology.items];
                      next[activeTechIdx] = { ...next[activeTechIdx]!, imageSrc: url };
                      return { ...p, technology: { ...p.technology, items: next } };
                    })
                  }
                  onPickFromLibrary={() =>
                    openPicker("image", "16x9-L", (url) =>
                      updateLocal((p) => {
                        const next = [...p.technology.items];
                        next[activeTechIdx] = { ...next[activeTechIdx]!, imageSrc: url };
                        return { ...p, technology: { ...p.technology, items: next } };
                      }),
                    )
                  }
                />

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>技术标题</div>
                  <Input
                    disabled={locked}
                    value={curTech.title}
                    onChange={(e) =>
                      updateLocal((p) => {
                        const next = [...p.technology.items];
                        next[activeTechIdx] = {
                          ...next[activeTechIdx]!,
                          title: e.target.value,
                        };
                        return { ...p, technology: { ...p.technology, items: next } };
                      })
                    }
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>说明文案</div>
                  <Input.TextArea
                    rows={3}
                    disabled={locked}
                    value={curTech.description}
                    onChange={(e) =>
                      updateLocal((p) => {
                        const next = [...p.technology.items];
                        next[activeTechIdx] = {
                          ...next[activeTechIdx]!,
                          description: e.target.value,
                        };
                        return { ...p, technology: { ...p.technology, items: next } };
                      })
                    }
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* 7. Bottom Contact Cards */}
        {section === "contact" && (
          <div>
            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>区块标题</div>
              <Input
                disabled={locked}
                value={value.contact.heading}
                onChange={(e) =>
                  updateLocal((p) => ({
                    ...p,
                    contact: { ...p.contact, heading: e.target.value },
                  }))
                }
              />
            </div>

            <div className={styles.itemStrip}>
              {value.contact.items.map((item, idx) => (
                <Button
                  key={item.id}
                  type="default"
                  className={`${styles.itemPill} ${styles.itemPillNoThumb} ${
                    idx === activeContactIdx ? styles.itemPillActive : ""
                  }`}
                  onClick={() => setActiveContactIdx(idx)}
                >
                  {item.title}
                </Button>
              ))}
            </div>

            {curContact && (
              <div className={styles.twoCol}>
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>卡片标题</div>
                  <Input
                    disabled={locked}
                    value={curContact.title}
                    onChange={(e) =>
                      updateLocal((p) => {
                        const next = [...p.contact.items];
                        next[activeContactIdx] = {
                          ...next[activeContactIdx]!,
                          title: e.target.value,
                        };
                        return { ...p, contact: { ...p.contact, items: next } };
                      })
                    }
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>按钮文字</div>
                  <Input
                    disabled={locked}
                    value={curContact.cta.label}
                    onChange={(e) =>
                      updateLocal((p) => {
                        const next = [...p.contact.items];
                        next[activeContactIdx] = {
                          ...next[activeContactIdx]!,
                          cta: { ...next[activeContactIdx]!.cta, label: e.target.value },
                        };
                        return { ...p, contact: { ...p.contact, items: next } };
                      })
                    }
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Right Live Preview */}
      <div className={styles.previewCol}>
        <div className={styles.previewHeader}>
          <span className={styles.previewTitle}>实时预览</span>

          <div className={styles.viewportPills} role="radiogroup" aria-label="预览设备尺寸">
            <Tooltip title="桌面视图">
              <Button
                type="text"
                className={`${styles.viewportBtn} ${
                  viewport === "desktop" ? styles.viewportBtnActive : ""
                }`}
                onClick={() => setViewport("desktop")}
                aria-label="桌面视图"
              >
                <MonitorIcon size={15} />
              </Button>
            </Tooltip>
            <Tooltip title="平板视图">
              <Button
                type="text"
                className={`${styles.viewportBtn} ${
                  viewport === "tablet" ? styles.viewportBtnActive : ""
                }`}
                onClick={() => setViewport("tablet")}
                aria-label="平板视图"
              >
                <TabletIcon size={15} />
              </Button>
            </Tooltip>
            <Tooltip title="手机视图">
              <Button
                type="text"
                className={`${styles.viewportBtn} ${
                  viewport === "mobile" ? styles.viewportBtnActive : ""
                }`}
                onClick={() => setViewport("mobile")}
                aria-label="手机视图"
              >
                <PhoneIcon size={15} />
              </Button>
            </Tooltip>
          </div>

          <div style={{ display: "inline-flex", gap: 2 }}>
            <Tooltip title="刷新预览">
              <Button
                type="text"
                className={styles.iconGhostBtn}
                onClick={bumpPreview}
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
                aria-label="新窗口打开预览"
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
            title={productPreview ? "产品页实时预览" : "首页实时预览"}
            className={styles.previewFrame}
            style={{ width: frameWidth }}
          />
        </div>
      </div>

      <AssetPickerModal
        open={pickerState.open}
        kind={pickerState.kind}
        defaultPreset={pickerState.preset}
        onCancel={() => setPickerState((s) => ({ ...s, open: false }))}
        onSelect={(url) => pickerState.onPick(url)}
      />
    </div>
  );
}
