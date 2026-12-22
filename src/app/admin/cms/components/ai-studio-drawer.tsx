"use client";

import { App, Button, Drawer, Input, InputNumber, Segmented, Select, Space } from "antd";
import { useEffect, useState } from "react";
import type { CmsArticlePayload } from "@/lib/cms/types";
import styles from "../cms.module.css";
import { CopyIcon, SparklesIcon } from "./cms-icons";

interface AiStudioDrawerProps {
  open: boolean;
  onClose: () => void;
  onArticleCreated?: (docKey: string) => void;
}

export function AiStudioDrawer({
  open,
  onClose,
  onArticleCreated,
}: AiStudioDrawerProps) {
  const { message } = App.useApp();
  const [mode, setMode] = useState<"press" | "polish">("press");
  const [aiLabel, setAiLabel] = useState("");
  const [brief, setBrief] = useState("");
  const [channel, setChannel] =
    useState<CmsArticlePayload["channel"]>("press_group");
  const [generating, setGenerating] = useState(false);
  const [draftArticle, setDraftArticle] = useState<CmsArticlePayload | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);

  const [polishText, setPolishText] = useState("");
  const [maxChars, setMaxChars] = useState(48);
  const [polishing, setPolishing] = useState(false);
  const [polishOut, setPolishOut] = useState<{
    polished: string;
    rationale: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/admin/cms/api/ai")
      .then((r) => r.json())
      .then((json: { ai?: { model?: string; label?: string } }) => {
        if (json.ai?.model) setAiLabel(json.ai.model);
        else if (json.ai?.label) setAiLabel(json.ai.label);
      })
      .catch(() => undefined);
  }, [open]);

  async function handleGeneratePress() {
    if (!brief.trim()) {
      message.warning("请先输入新闻或产品要点");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/admin/cms/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate-press", brief, channel }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        article?: CmsArticlePayload;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.article) {
        message.error(json.error || "生成失败");
        return;
      }
      setDraftArticle(json.article);
      message.success("已生成稿件，确认后可直接存入新闻动态");
    } finally {
      setGenerating(false);
    }
  }

  async function saveGeneratedToNewsroom() {
    if (!draftArticle) return;
    setSavingDraft(true);
    try {
      const res = await fetch("/admin/cms/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType: "article",
          payload: draftArticle,
          note: "AI 助手生成草稿",
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        document?: { docKey: string };
        error?: string;
      };
      if (!res.ok || !json.ok || !json.document) {
        message.error(json.error || "存入失败");
        return;
      }
      message.success("已存为新闻草稿");
      onArticleCreated?.(json.document.docKey);
      setDraftArticle(null);
      setBrief("");
    } finally {
      setSavingDraft(false);
    }
  }

  async function handlePolish() {
    if (!polishText.trim()) return;
    setPolishing(true);
    try {
      const res = await fetch("/admin/cms/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "polish-copy",
          text: polishText,
          maxChars,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        polished?: string;
        rationale?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.polished) {
        message.error(json.error || "润色失败");
        return;
      }
      setPolishOut({
        polished: json.polished,
        rationale: json.rationale || "",
      });
    } finally {
      setPolishing(false);
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="default"
      title={
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <SparklesIcon size={16} />
          <span>AI 写作助手</span>
        </span>
      }
      footer={
        aiLabel ? (
          <div style={{ fontSize: 12, color: "#8590a2" }}>
            模型：{aiLabel}
          </div>
        ) : null
      }
    >
      <Space orientation="vertical" style={{ width: "100%" }} size={20}>
        <Segmented
          block
          value={mode}
          onChange={(v) => setMode(v as "press" | "polish")}
          options={[
            { label: "写新闻 / 故事", value: "press" },
            { label: "精简标题文案", value: "polish" },
          ]}
        />

        {mode === "press" ? (
          <div>
            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>文章类型</div>
              <Select
                value={channel}
                onChange={setChannel}
                style={{ width: "100%" }}
                options={[
                  { label: "集团新闻", value: "press_group" },
                  { label: "技术通稿", value: "press_trade" },
                  { label: "临时公告", value: "press_adhoc" },
                  { label: "客户故事", value: "story" },
                ]}
              />
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>输入原始要点</div>
              <Input.TextArea
                rows={6}
                placeholder="例如：发布新一代 HWS20 智能静压液位传感器，±0.1% 精度，IP68 防护，适用于智慧水务与数据中心液冷..."
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
              />
            </div>

            <Button
              type="primary"
              block
              loading={generating}
              onClick={() => void handleGeneratePress()}
              icon={<SparklesIcon size={14} />}
            >
              生成稿件
            </Button>

            {draftArticle && (
              <div
                style={{
                  marginTop: 18,
                  padding: 16,
                  borderRadius: 12,
                  background: "#f7f8fa",
                  border: "1px solid #e6e9ef",
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 8 }}>
                  {draftArticle.title}
                </div>
                <ul
                  style={{
                    margin: "0 0 14px",
                    paddingLeft: 18,
                    fontSize: 13,
                    color: "#5b6472",
                    lineHeight: 1.6,
                  }}
                >
                  {draftArticle.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
                <Button
                  type="primary"
                  block
                  loading={savingDraft}
                  onClick={() => void saveGeneratedToNewsroom()}
                >
                  存入新闻动态草稿
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className={styles.fieldGroup}>
              <div className={styles.fieldLabelRow}>待精简文案</div>
              <Input.TextArea
                rows={4}
                placeholder="粘贴过长的标题或卡片文案..."
                value={polishText}
                onChange={(e) => setPolishText(e.target.value)}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <Space size={8}>
                <span style={{ fontSize: 13, color: "#5b6472" }}>字数上限</span>
                <InputNumber
                  min={16}
                  max={240}
                  value={maxChars}
                  onChange={(v) => setMaxChars(typeof v === "number" ? v : 48)}
                />
              </Space>
              <Button
                type="primary"
                loading={polishing}
                onClick={() => void handlePolish()}
              >
                开始润色
              </Button>
            </div>

            {polishOut && (
              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: "#f7f8fa",
                  border: "1px solid #e6e9ef",
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 6 }}>
                  {polishOut.polished}
                </div>
                {polishOut.rationale && (
                  <p style={{ margin: "0 0 12px", fontSize: 13, color: "#5b6472" }}>
                    {polishOut.rationale}
                  </p>
                )}
                <Button
                  size="small"
                  icon={<CopyIcon size={13} />}
                  onClick={() => {
                    void navigator.clipboard.writeText(polishOut.polished);
                    message.success("已复制");
                  }}
                >
                  复制结果
                </Button>
              </div>
            )}
          </div>
        )}
      </Space>
    </Drawer>
  );
}
