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
  Switch,
  Tooltip,
} from "antd";
import { useCallback, useEffect, useState } from "react";
import type {
  CmsActor,
  CmsCampaignPayload,
  CmsDocumentDetail,
  CmsDocumentSummary,
  CmsPartnerPayload,
} from "@/lib/cms/types";
import { partnerFilterGroups } from "@/lib/new-fresh/subpages-data";
import styles from "../cms.module.css";
import { AssetPickerModal } from "./asset-picker-modal";
import { ExternalIcon, PlusIcon, RefreshIcon } from "./cms-icons";
import { MediaSlotPicker } from "./media-slot-picker";
import { useCmsDocument } from "./use-cms-document";
import { WorkflowBar } from "./workflow-bar";
import { useAdminLeave } from "@/components/admin-workspace";

export function CampaignPartnersStudio({ actor, initialKey }: { actor: CmsActor; initialKey?: string }) {
  const { message } = App.useApp();
  const confirmLeave = useAdminLeave();
  const [subMode, setSubMode] = useState<"campaign" | "partners">(initialKey?.startsWith("partner:") ? "partners" : "campaign");
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [partners, setPartners] = useState<CmsDocumentSummary[]>([]);
  const [loadingPartners, setLoadingPartners] = useState(false);
  const [selectedPartnerKey, setSelectedPartnerKey] = useState<string | null>(
    initialKey?.startsWith("partner:") ? initialKey : null,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCountry, setNewCountry] = useState("China");
  const [newCity, setNewCity] = useState("");
  const [picker, setPicker] = useState<{
    open: boolean;
    onPick: (url: string) => void;
  }>({ open: false, onPick: () => undefined });

  const campaignEditor = useCmsDocument<CmsCampaignPayload>(
    subMode === "campaign" ? "page:campaign:engineered-to-outrun" : null,
  );

  const loadPartners = useCallback(async () => {
    setLoadingPartners(true);
    try {
      const res = await fetch("/admin/cms/api/documents?docType=partner", {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        documents?: CmsDocumentSummary[];
      };
      const rows = json.documents ?? [];
      setPartners(rows);
      setSelectedPartnerKey((prev) =>
        prev && rows.some((r) => r.docKey === prev)
          ? prev
          : rows[0]?.docKey ?? null,
      );
    } finally {
      setLoadingPartners(false);
    }
  }, []);

  useEffect(() => {
    if (subMode === "partners") loadPartners();
  }, [subMode, loadPartners]);

  const partnerEditor = useCmsDocument<CmsPartnerPayload>(
    subMode === "partners" ? selectedPartnerKey : null,
  );

  async function createPartner() {
    if (!newName.trim() || !newCity.trim()) {
      message.warning("请填写公司名称与城市");
      return;
    }
    setCreating(true);
    try {
      const id = `cp-${Date.now().toString(36)}`;
      const payload: CmsPartnerPayload = {
        id,
        name: newName.trim(),
        country: newCountry,
        city: newCity.trim(),
        addressLines: [`${newCity.trim()} Industrial Park`, newCountry],
        products: ["Measurement and Analytics", "Control Systems"],
        channelTypes: ["Authorized Distributor"],
        productLine: "Industrial Sensors & Flow",
        expertise: "Authorized Distributor",
        valueProvider: true,
      };
      const res = await fetch("/admin/cms/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType: "partner",
          payload,
          note: "新增渠道伙伴",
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
      message.success("已添加渠道伙伴草稿");
      setCreateOpen(false);
      setNewName("");
      setNewCity("");
      await loadPartners();
      setSelectedPartnerKey(json.document.docKey);
    } finally {
      setCreating(false);
    }
  }

  const curCampaignTab =
    campaignEditor.value?.tabs[activeTabIdx] ?? campaignEditor.value?.tabs[0];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Segmented
          value={subMode}
          onChange={(v) => { if (v !== subMode && confirmLeave()) setSubMode(v as "campaign" | "partners"); }}
          options={[
            { label: "品牌专题页", value: "campaign" },
            { label: "全球渠道商", value: "partners" },
          ]}
        />
        <Tooltip title="打开线上页面">
          <a
            href={
              subMode === "campaign"
                ? "/new/engineered-to-outrun"
                : "/new/where-to-buy"
            }
            target="_blank"
            rel="noreferrer"
            className={styles.iconGhostBtn}
            aria-label="打开线上页面"
          >
            <ExternalIcon size={15} />
          </a>
        </Tooltip>
      </div>

      {subMode === "campaign" ? (
        campaignEditor.loading || !campaignEditor.doc || !campaignEditor.value ? (
          <div className={styles.skeletonCard}>
            <div className={styles.skeletonBar} style={{ width: "45%" }} />
            <div className={styles.skeletonBar} style={{ width: "100%", height: 180 }} />
          </div>
        ) : (
          <div className={styles.splitGrid}>
            <Card size="small" className={styles.surface}>
              <WorkflowBar
                doc={campaignEditor.doc}
                actor={actor}
                diff={campaignEditor.diff}
                dirty={campaignEditor.dirty}
                busy={campaignEditor.busy}
                lastPurgeNote={campaignEditor.lastPurgeNote}
                onSaveDraft={async () =>
                  campaignEditor.runCommand(
                    {
                      action: "save",
                      expectedHead: campaignEditor.doc!.head,
                      payload: campaignEditor.value as unknown as Record<string, unknown>,
                      note: "更新品牌专题页",
                    },
                    "草稿已保存",
                  )
                }
                onDiscardDraft={async () => {
                  if (!campaignEditor.doc?.draft) return;
                  await campaignEditor.runCommand(
                    {
                      action: "discard-draft",
                      expectedHead: campaignEditor.doc.head,
                      expectedDraft: campaignEditor.doc.draft.id,
                    },
                    "已恢复线上版本",
                  );
                }}
                onSubmitReview={async (freshDoc) => {
                  await campaignEditor.runCommand(
                    { action: "submit", expectedHead: freshDoc?.head ?? campaignEditor.doc!.head },
                    "已提交审核",
                  );
                }}
                onPublish={async (directFromDraft, freshDoc?: CmsDocumentDetail) => {
                  const target = freshDoc ?? campaignEditor.doc!;
                  await campaignEditor.runCommand(
                    {
                      action: "publish",
                      expectedHead: target.head,
                      expectedSubmission: target.submitted?.id,
                      directFromDraft,
                    },
                    "专题页已发布上线",
                  );
                }}
                onReject={async (reason) => {
                  if (!campaignEditor.doc?.submitted) return;
                  await campaignEditor.runCommand(
                    {
                      action: "reject",
                      expectedHead: campaignEditor.doc.head,
                      expectedSubmission: campaignEditor.doc.submitted.id,
                      reason,
                    },
                    "已退回草稿",
                  );
                }}
                onRollback={async (revisionId) => {
                  await campaignEditor.runCommand(
                    { action: "rollback", expectedHead: campaignEditor.doc!.head, revisionId },
                    "已恢复历史版本",
                  );
                }}
              />

              <div className={styles.fieldGroup}>
                <div className={styles.fieldLabelRow}>主标题</div>
                <Input
                  disabled={Boolean(campaignEditor.doc.submitted)}
                  value={campaignEditor.value.headline}
                  onChange={(e) =>
                    campaignEditor.updateLocal((p) => ({
                      ...p,
                      headline: e.target.value,
                    }))
                  }
                />
              </div>
              <div className={styles.fieldGroup}>
                <div className={styles.fieldLabelRow}>副标题</div>
                <Input
                  disabled={Boolean(campaignEditor.doc.submitted)}
                  value={campaignEditor.value.subtitle}
                  onChange={(e) =>
                    campaignEditor.updateLocal((p) => ({
                      ...p,
                      subtitle: e.target.value,
                    }))
                  }
                />
              </div>
              <div className={styles.fieldGroup}>
                <div className={styles.fieldLabelRow}>宣言标题</div>
                <Input
                  disabled={Boolean(campaignEditor.doc.submitted)}
                  value={campaignEditor.value.manifesto.heading}
                  onChange={(e) =>
                    campaignEditor.updateLocal((p) => ({
                      ...p,
                      manifesto: { ...p.manifesto, heading: e.target.value },
                    }))
                  }
                />
              </div>

              <hr className={styles.sectionDivider} />

              <div className={styles.fieldGroup} style={{ marginTop: 10 }}>
                <div className={styles.fieldLabelRow}>使命板块</div>
                <div className={styles.itemStrip}>
                  {campaignEditor.value.tabs.map((tab, idx) => (
                    <Button
                      key={tab.id}
                      type="default"
                      className={`${styles.itemPill} ${
                        idx === activeTabIdx ? styles.itemPillActive : ""
                      }`}
                      onClick={() => setActiveTabIdx(idx)}
                    >
                      <img
                        src={tab.imageSrc}
                        alt=""
                        className={styles.itemPillThumb}
                        referrerPolicy="no-referrer"
                      />
                      <span>{tab.label}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {curCampaignTab && (
                <>
                  <MediaSlotPicker
                    label={`板块配图 · ${curCampaignTab.label}`}
                    value={curCampaignTab.imageSrc}
                    kind="image"
                    aspect="16/9"
                    disabled={Boolean(campaignEditor.doc.submitted)}
                    onChange={(url) =>
                      campaignEditor.updateLocal((p) => {
                        const next = [...p.tabs];
                        next[activeTabIdx] = { ...next[activeTabIdx]!, imageSrc: url };
                        return { ...p, tabs: next };
                      })
                    }
                    onPickFromLibrary={() =>
                      setPicker({
                        open: true,
                        onPick: (url) =>
                          campaignEditor.updateLocal((p) => {
                            const next = [...p.tabs];
                            next[activeTabIdx] = { ...next[activeTabIdx]!, imageSrc: url };
                            return { ...p, tabs: next };
                          }),
                      })
                    }
                  />

                  <div className={styles.twoCol}>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>标签名</div>
                      <Input
                        disabled={Boolean(campaignEditor.doc.submitted)}
                        value={curCampaignTab.label}
                        onChange={(e) =>
                          campaignEditor.updateLocal((p) => {
                            const next = [...p.tabs];
                            next[activeTabIdx] = {
                              ...next[activeTabIdx]!,
                              label: e.target.value,
                            };
                            return { ...p, tabs: next };
                          })
                        }
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <div className={styles.fieldLabelRow}>标题</div>
                      <Input
                        disabled={Boolean(campaignEditor.doc.submitted)}
                        value={curCampaignTab.title}
                        onChange={(e) =>
                          campaignEditor.updateLocal((p) => {
                            const next = [...p.tabs];
                            next[activeTabIdx] = {
                              ...next[activeTabIdx]!,
                              title: e.target.value,
                            };
                            return { ...p, tabs: next };
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>说明</div>
                    <Input.TextArea
                      rows={3}
                      disabled={Boolean(campaignEditor.doc.submitted)}
                      value={curCampaignTab.body}
                      onChange={(e) =>
                        campaignEditor.updateLocal((p) => {
                          const next = [...p.tabs];
                          next[activeTabIdx] = {
                            ...next[activeTabIdx]!,
                            body: e.target.value,
                          };
                          return { ...p, tabs: next };
                        })
                      }
                    />
                  </div>
                </>
              )}
            </Card>

            <div className={styles.previewCol}>
              <div className={styles.previewHeader}>
                <span className={styles.previewTitle}>实时预览</span>
                <Tooltip title="刷新预览">
                  <Button
                    type="text"
                    className={styles.iconGhostBtn}
                    onClick={campaignEditor.bumpPreview}
                    aria-label="刷新预览"
                  >
                    <RefreshIcon size={15} />
                  </Button>
                </Tooltip>
              </div>
              <div className={styles.previewStage}>
                <iframe
                  key={campaignEditor.previewNonce}
                  src={`/admin/cms/preview?docKey=page:campaign:engineered-to-outrun&rev=${encodeURIComponent(campaignEditor.doc.submitted?.id ?? campaignEditor.doc.draft?.id ?? campaignEditor.doc.published?.id ?? "")}&v=${campaignEditor.previewNonce}`}
                  title="品牌专题实时预览"
                  className={styles.previewFrame}
                  style={{ width: "100%" }}
                />
              </div>
            </div>
          </div>
        )
      ) : (
        <div className={styles.directorySplit}>
          <Card size="small" className={styles.listPanel}>
            <div className={styles.listToolbar} style={{ justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, fontWeight: 500, color: "#5b6472" }}>
                共 {partners.length} 家
              </span>
              <Button
                size="small"
                type="primary"
                icon={<PlusIcon size={14} />}
                onClick={() => { if (confirmLeave()) setCreateOpen(true); }}
              >
                新增
              </Button>
            </div>

            {loadingPartners ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className={styles.skeletonBar} style={{ height: 42 }} />
                ))}
              </div>
            ) : (
              <div className={styles.listScroll}>
                {partners.map((p) => (
                  <Button
                    key={p.docKey}
                    type="text"
                    className={`${styles.listRow} ${
                      p.docKey === selectedPartnerKey ? styles.listRowActive : ""
                    }`}
                    onClick={() => { if (p.docKey !== selectedPartnerKey && confirmLeave()) setSelectedPartnerKey(p.docKey); }}
                  >
                    <div className={styles.listRowTitle}>{p.title}</div>
                    <div className={styles.listRowMeta}>
                      <span
                        className={`${styles.statusDot} ${
                          p.workflow === "approved"
                            ? styles.statusDotOk
                            : styles.statusDotBlue
                        }`}
                      />
                      <span>{p.workflow === "approved" ? (p.listed ? "已上线" : "已下架") : "草稿"}</span>
                    </div>
                  </Button>
                ))}
              </div>
            )}
          </Card>

          <Card size="small" className={styles.surface}>
            {partnerEditor.loading ||
            !partnerEditor.doc ||
            !partnerEditor.value ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="从左侧选择渠道伙伴" />
            ) : (
              <>
                <WorkflowBar
                  doc={partnerEditor.doc}
                  onListingChange={async listed => {
                    await partnerEditor.runCommand({ action: listed ? "list" : "unlist", expectedHead: partnerEditor.doc!.head },
                      listed ? "已重新上架" : "已下架");
                    await loadPartners();
                  }}
                  actor={actor}
                  diff={partnerEditor.diff}
                  dirty={partnerEditor.dirty}
                  busy={partnerEditor.busy}
                  lastPurgeNote={partnerEditor.lastPurgeNote}
                  onSaveDraft={async () => {
                    const res = await partnerEditor.runCommand(
                      {
                        action: "save",
                        expectedHead: partnerEditor.doc!.head,
                        payload: partnerEditor.value as unknown as Record<string, unknown>,
                        title: `${partnerEditor.value!.name} (${partnerEditor.value!.city}, ${partnerEditor.value!.country})`,
                        note: "更新渠道伙伴",
                      },
                      "草稿已保存",
                    );
                    await loadPartners();
                    return res;
                  }}
                  onDiscardDraft={async () => {
                    if (!partnerEditor.doc?.draft) return;
                    await partnerEditor.runCommand(
                      {
                        action: "discard-draft",
                        expectedHead: partnerEditor.doc.head,
                        expectedDraft: partnerEditor.doc.draft.id,
                      },
                      "已恢复线上版本",
                    );
                    await loadPartners();
                  }}
                  onSubmitReview={async (freshDoc) => {
                    await partnerEditor.runCommand(
                      { action: "submit", expectedHead: freshDoc?.head ?? partnerEditor.doc!.head },
                      "已提交审核",
                    );
                    await loadPartners();
                  }}
                  onPublish={async (directFromDraft, freshDoc?: CmsDocumentDetail) => {
                    const target = freshDoc ?? partnerEditor.doc!;
                    await partnerEditor.runCommand(
                      {
                        action: "publish",
                        expectedHead: target.head,
                        expectedSubmission: target.submitted?.id,
                        directFromDraft,
                      },
                      "渠道伙伴已上线",
                    );
                    await loadPartners();
                  }}
                  onReject={async (reason) => {
                    if (!partnerEditor.doc?.submitted) return;
                    await partnerEditor.runCommand(
                      {
                        action: "reject",
                        expectedHead: partnerEditor.doc.head,
                        expectedSubmission: partnerEditor.doc.submitted.id,
                        reason,
                      },
                      "已退回草稿",
                    );
                    await loadPartners();
                  }}
                  onRollback={async (revisionId) => {
                    await partnerEditor.runCommand(
                      {
                        action: "rollback",
                        expectedHead: partnerEditor.doc!.head,
                        revisionId,
                      },
                      "已恢复历史版本",
                    );
                    await loadPartners();
                  }}
                />

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>公司名称</div>
                  <Input
                    disabled={Boolean(partnerEditor.doc.submitted)}
                    value={partnerEditor.value.name}
                    onChange={(e) =>
                      partnerEditor.updateLocal((p) => ({
                        ...p,
                        name: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className={styles.colorGrid}>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>国家 / 地区</div>
                    <Input
                      disabled={Boolean(partnerEditor.doc.submitted)}
                      value={partnerEditor.value.country}
                      onChange={(e) =>
                        partnerEditor.updateLocal((p) => ({
                          ...p,
                          country: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>城市</div>
                    <Input
                      disabled={Boolean(partnerEditor.doc.submitted)}
                      value={partnerEditor.value.city}
                      onChange={(e) =>
                        partnerEditor.updateLocal((p) => ({
                          ...p,
                          city: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <div className={styles.fieldLabelRow}>官方认证伙伴</div>
                    <div style={{ height: 38, display: "flex", alignItems: "center" }}>
                      <Switch
                        disabled={Boolean(partnerEditor.doc.submitted)}
                        checked={partnerEditor.value.valueProvider}
                        onChange={(v) =>
                          partnerEditor.updateLocal((p) => ({
                            ...p,
                            valueProvider: v,
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>主营类别</div>
                  <Select
                    mode="tags"
                    disabled={Boolean(partnerEditor.doc.submitted)}
                    value={[...partnerEditor.value.products]}
                    options={partnerFilterGroups.productTypes.map((v) => ({
                      label: v,
                      value: v,
                    }))}
                    onChange={(vals) =>
                      partnerEditor.updateLocal((p) => ({
                        ...p,
                        products: vals,
                      }))
                    }
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>地址（每行一行）</div>
                  <Input.TextArea
                    rows={3}
                    disabled={Boolean(partnerEditor.doc.submitted)}
                    value={partnerEditor.value.addressLines.join("\n")}
                    onChange={(e) =>
                      partnerEditor.updateLocal((p) => ({
                        ...p,
                        addressLines: e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }))
                    }
                  />
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      <Modal
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        title="新增渠道伙伴"
        okText="创建"
        confirmLoading={creating}
        onOk={() => void createPartner()}
      >
        <div className={styles.fieldGroup}>
          <div className={styles.fieldLabelRow}>公司全称</div>
          <Input
            placeholder="例如：Shenzhen Precision Controls Co., Ltd."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
        </div>
        <div className={styles.twoCol}>
          <div className={styles.fieldGroup}>
            <div className={styles.fieldLabelRow}>国家 / 地区</div>
            <Select
              value={newCountry}
              onChange={setNewCountry}
              style={{ width: "100%" }}
              options={[
                "China",
                "Germany",
                "United States",
                "Singapore",
                "Switzerland",
                "United Kingdom",
              ].map((c) => ({ label: c, value: c }))}
            />
          </div>
          <div className={styles.fieldGroup}>
            <div className={styles.fieldLabelRow}>城市</div>
            <Input
              placeholder="例如：Shenzhen"
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      <AssetPickerModal
        open={picker.open}
        kind="image"
        defaultPreset="16x9-L"
        onCancel={() => setPicker((p) => ({ ...p, open: false }))}
        onSelect={(url) => picker.onPick(url)}
      />
    </div>
  );
}
