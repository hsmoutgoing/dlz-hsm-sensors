"use client";

import { App, Button, Card, Empty, Input, Segmented, Tooltip } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CloudflareStackStatus,
  CmsAsset,
  CmsAssetKind,
  CmsImagePreset,
} from "@/lib/cms/types";
import styles from "../cms.module.css";
import { CopyIcon, UploadIcon } from "./cms-icons";

export function MediaDam({ cloudflare, canPublish }: { cloudflare: CloudflareStackStatus; canPublish: boolean }) {
  const { message } = App.useApp();
  const [assets, setAssets] = useState<CmsAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterKind, setFilterKind] = useState<"all" | CmsAssetKind>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [savingFocal, setSavingFocal] = useState(false);
  const [draftFocalX, setDraftFocalX] = useState(0.5);
  const [draftFocalY, setDraftFocalY] = useState(0.5);
  const [draftAlt, setDraftAlt] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filterKind === "all" ? "" : `?kind=${filterKind}`;
      const res = await fetch(`/admin/cms/api/assets${qs}`, { cache: "no-store" });
      const json = (await res.json()) as { ok?: boolean; assets?: CmsAsset[] };
      const list = json.assets ?? [];
      setAssets(list);
      setSelectedId((prev) =>
        prev && list.some((a) => a.id === prev) ? prev : list[0]?.id ?? null,
      );
    } finally {
      setLoading(false);
    }
  }, [filterKind]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const selected = assets.find((a) => a.id === selectedId) ?? null;

  useEffect(() => {
    if (!selected) return;
    setDraftFocalX(selected.focalX);
    setDraftFocalY(selected.focalY);
    setDraftAlt(selected.altDefault);
  }, [selected]);

  async function handleFileUpload(file: File) {
    setUploading(true);
    try {
      const presignRes = await fetch("/admin/cms/api/assets/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type || "application/octet-stream",
          bytes: file.size,
        }),
      });
      const presign = (await presignRes.json()) as {
        ok?: boolean;
        error?: string;
        assetId: string;
        kind: CmsAssetKind;
        filename: string;
        contentType: string;
        bytes: number;
        uploadUrl: string;
        headers: Record<string, string>;
        provider: "cloudflare-r2" | "local-r2";
        objectKey: string;
        publicUrl: string | null;
      };
      if (!presignRes.ok || !presign.ok) {
        message.error(presign.error || "获取上传权限失败");
        return;
      }

      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: presign.headers,
        body: file,
      });
      if (!putRes.ok) {
        message.error(`上传失败（HTTP ${putRes.status}）`);
        return;
      }

      const finalizeRes = await fetch("/admin/cms/api/assets/presign", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetId: presign.assetId,
          kind: presign.kind,
          filename: presign.filename,
          contentType: presign.contentType,
          bytes: presign.bytes,
          objectKey: presign.objectKey,
          provider: presign.provider,
          publicUrl: presign.publicUrl,
          altDefault: file.name.replace(/\.[^.]+$/, ""),
        }),
      });
      const fin = (await finalizeRes.json()) as {
        ok?: boolean;
        asset?: CmsAsset;
        error?: string;
      };
      if (!finalizeRes.ok || !fin.ok || !fin.asset) {
        message.error(fin.error || "入库失败");
        return;
      }

      message.success(`已上传：${file.name}`);
      await loadAssets();
      setSelectedId(fin.asset.id);
    } catch {
      message.error("上传失败，请检查网络和存储设置后重试");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const fx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const fy = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    setDraftFocalX(Math.round(fx * 1000) / 1000);
    setDraftFocalY(Math.round(fy * 1000) / 1000);
  }

  async function saveFocalAndAlt(visibility?: CmsAsset["visibility"]) {
    if (!selected) return;
    setSavingFocal(true);
    try {
      const res = await fetch(`/admin/cms/api/assets/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          focalX: draftFocalX,
          focalY: draftFocalY,
          altDefault: draftAlt,
          visibility,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        asset?: CmsAsset;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.asset) {
        message.error(json.error || "保存失败");
        return;
      }
      setAssets((prev) =>
        prev.map((item) => (item.id === json.asset!.id ? json.asset! : item)),
      );
      message.success(visibility ? "资料公开状态已更新" : "已更新焦点与描述");
    } catch {
      message.error("保存失败，请刷新后重试");
    } finally {
      setSavingFocal(false);
    }
  }

  function copyUrl(url: string, label: string) {
    navigator.clipboard.writeText(url).then(
      () => message.success(`已复制${label}链接`),
      () => message.info(url),
    );
  }

  const previewPresetUrl = (asset: CmsAsset, preset: CmsImagePreset) => {
    if (asset.kind !== "image") return asset.urls.original;
    return `/api/cms/media/${asset.id}?preset=${preset}&fx=${draftFocalX}&fy=${draftFocalY}`;
  };

  return (
    <div className={styles.damGrid}>
      {/* Left: Clean Dropzone + Asset Grid */}
      <Card size="small" className={styles.surface}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,application/pdf"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFileUpload(file);
          }}
        />

        <div
          role="button"
          tabIndex={0}
          className={styles.uploadDropzone}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFileUpload(file);
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <UploadIcon size={18} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>
                {uploading ? "正在上传…" : "点击或拖拽文件上传"}
              </div>
              <div style={{ fontSize: 12, color: "#8590a2", marginTop: 2 }}>
                图片、高清视频（120MB 内）或 PDF ·{" "}
                {cloudflare.r2Configured ? "R2 已配置" : cloudflare.localMedia ? "本地存储" : "媒体存储未配置"}
                {!cloudflare.localMedia && !cloudflare.documentBucketConfigured && " · 私有 PDF 存储未配置"}
              </div>
            </div>
          </div>
          <Button type="primary" size="small" loading={uploading}>
            选择文件
          </Button>
        </div>

        <Segmented
          block
          size="small"
          value={filterKind}
          onChange={(v) => setFilterKind(v as "all" | CmsAssetKind)}
          options={[
            { label: "全部", value: "all" },
            { label: "图片", value: "image" },
            { label: "视频", value: "video" },
            { label: "文档", value: "document" },
          ]}
        />

        {loading ? (
          <div className={styles.assetGrid}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className={styles.skeletonBar} style={{ height: 136 }} />
            ))}
          </div>
        ) : assets.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="还没有上传素材，拖入一张图片即可体验智能裁切"
          />
        ) : (
          <div className={styles.assetGrid}>
            {assets.map((asset) => (
              <Button
                key={asset.id}
                aria-pressed={asset.id === selectedId}
                className={`${styles.assetTile} ${
                  asset.id === selectedId ? styles.assetTileActive : ""
                }`}
                onClick={() => setSelectedId(asset.id)}
              >
                <div className={styles.assetThumbBox}>
                  {asset.kind === "image" ? (
                    <img src={asset.urls.thumb} alt={asset.altDefault} />
                  ) : (
                    <span>{asset.kind === "video" ? "VIDEO" : "PDF"}</span>
                  )}
                </div>
                <div className={styles.assetMeta}>
                  <div
                    style={{
                      fontWeight: 500,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {asset.filename}
                  </div>
                  <div style={{ color: "#8590a2", fontSize: 11.5, marginTop: 2 }}>
                    {(asset.bytes / 1024).toFixed(0)} KB
                  </div>
                </div>
              </Button>
            ))}
          </div>
        )}
      </Card>

      {/* Right: Visual Focal Point Canvas & Crop Previews */}
      <Card size="small" className={styles.surface}>
        {!selected ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="从左侧选择图片以调整裁切焦点或复制链接"
          />
        ) : (
          <>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {selected.filename}
                </div>
                <div style={{ fontSize: 12.5, color: "#8590a2", marginTop: 2 }}>
                  {selected.width && selected.height
                    ? `${selected.width} × ${selected.height} px · `
                    : ""}
                  {(selected.bytes / 1024).toFixed(0)} KB
                </div>
              </div>
              <Button
                size="small"
                icon={<CopyIcon size={13} />}
                disabled={selected.visibility === "private"}
                onClick={() => copyUrl(selected.urls.original, "原文件")}
              >
                复制链接
              </Button>
            </div>

            {selected.kind === "image" ? (
              <>
                <div>
                  <div className={styles.fieldLabelRow} style={{ marginBottom: 8 }}>
                    <span>点击画面设置主体焦点</span>
                    <span className={styles.charHint}>
                      {Math.round(draftFocalX * 100)}% · {Math.round(draftFocalY * 100)}%
                    </span>
                  </div>
                  <div className={styles.focalCanvas} onClick={handleCanvasClick}>
                    <img src={selected.urls.original} alt={selected.altDefault} />
                    <div
                      className={styles.focalPin}
                      style={{
                        left: `${draftFocalX * 100}%`,
                        top: `${draftFocalY * 100}%`,
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <Input
                    value={draftAlt}
                    onChange={(e) => setDraftAlt(e.target.value)}
                    placeholder="图片说明（用于无障碍与搜索）"
                  />
                  <Button
                    type="primary"
                    loading={savingFocal}
                    onClick={() => void saveFocalAndAlt()}
                  >
                    保存焦点
                  </Button>
                </div>

                <div>
                  <div className={styles.fieldLabelRow} style={{ marginBottom: 10 }}>
                    <span>自动适配比例预览</span>
                  </div>
                  <div className={styles.presetPreviewGrid}>
                    {(
                      [
                        { key: "16x9-L" as const, label: "16:9 横幅", ratio: "16 / 9" },
                        { key: "3x4-L" as const, label: "3:4 竖卡", ratio: "3 / 4" },
                        { key: "1x1-L" as const, label: "1:1 方图", ratio: "1 / 1" },
                      ]
                    ).map((p) => (
                      <div key={p.key} className={styles.presetCard}>
                        <div
                          className={styles.presetImgFrame}
                          style={{ aspectRatio: p.ratio }}
                        >
                          <img
                            src={previewPresetUrl(selected, p.key)}
                            alt={p.label}
                          />
                        </div>
                        <div className={styles.presetFooter}>
                          <span>{p.label}</span>
                          <Tooltip title={`复制 ${p.label} 链接`}>
                            <Button
                              type="text"
                              className={styles.iconGhostBtn}
                              onClick={() => copyUrl(selected.urls[p.key], p.label)}
                              aria-label={`复制 ${p.label}`}
                            >
                              <CopyIcon size={14} />
                            </Button>
                          </Tooltip>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : selected.kind === "video" ? (
              <video
                controls
                style={{
                  width: "100%",
                  maxHeight: 380,
                  borderRadius: 10,
                  background: "#000",
                }}
                src={selected.urls.original}
              />
            ) : (
              <div
                style={{
                  padding: 20,
                  borderRadius: 10,
                  background: "#f7f8fa",
                  border: "1px solid #e6e9ef",
                  fontSize: 13.5,
                  color: "#5b6472",
                }}
              >
                <p>{selected.visibility === "private" ? "私有 · 仅后台可预览" : "公开 · 关联的产品系列或新闻发布后可下载"}</p>
                <Button href={"/admin/cms/api/assets/" + selected.id} target="_blank">预览 PDF</Button>
                {canPublish && (
                  <Button loading={savingFocal} style={{ marginLeft: 8 }}
                    onClick={() => saveFocalAndAlt(selected.visibility === "private" ? "public" : "private")}>
                    {selected.visibility === "private" ? "设为公开" : "撤回公开"}
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
