"use client";

import { Button, Input, Tooltip } from "antd";
import { useState } from "react";
import type { CmsAssetKind } from "@/lib/cms/types";
import styles from "../cms.module.css";
import { ImageIcon, LinkIcon, VideoIcon } from "./cms-icons";

interface MediaSlotPickerProps {
  label: string;
  value: string;
  kind?: CmsAssetKind;
  aspect?: "16/9" | "3/4" | "logo" | "banner";
  disabled?: boolean;
  onChange: (nextUrl: string) => void;
  onPickFromLibrary: () => void;
}

/**
 * Visual-first media selector: shows the actual image/video preview with a
 * single click-to-replace trigger, tucking the raw URL input behind a subtle
 * link icon so non-technical editors never stare at long CDN strings.
 */
export function MediaSlotPicker({
  label,
  value,
  kind = "image",
  aspect = "16/9",
  disabled = false,
  onChange,
  onPickFromLibrary,
}: MediaSlotPickerProps) {
  const [urlOpen, setUrlOpen] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string>();

  const isVideo = kind === "video";
  const isLogo = aspect === "logo";

  return (
    <div className={styles.fieldGroup}>
      <div className={styles.fieldLabelRow}>
        <span>{label}</span>
        <div className={styles.inlineMetaActions}>
          <Tooltip title={urlOpen ? "收起手动链接" : "手动粘贴链接"}>
            <Button
              type="text"
              className={`${styles.iconGhostBtn} ${urlOpen ? styles.iconGhostBtnActive : ""}`}
              onClick={() => setUrlOpen((v) => !v)}
              aria-label="手动输入链接"
            >
              <LinkIcon size={14} />
            </Button>
          </Tooltip>
        </div>
      </div>

      <div
        className={`${styles.mediaSlotCard} ${
          isLogo
            ? styles.mediaSlotLogo
            : aspect === "3/4"
              ? styles.mediaSlotPortrait
              : styles.mediaSlotWide
        }`}
      >
        {value ? (
          isVideo ? (
            <div className={styles.mediaVideoBadge}>
              <VideoIcon size={20} />
              <span>已关联背景视频</span>
            </div>
          ) : failedUrl === value ? (
            <div className={styles.mediaSlotEmpty}><ImageIcon size={20} />图片暂时无法预览</div>
          ) : (
            <img
              onError={() => setFailedUrl(value)}
              src={value}
              alt={label}
              className={isLogo ? styles.mediaSlotImgLogo : styles.mediaSlotImg}
              referrerPolicy="no-referrer"
            />
          )
        ) : (
          <div className={styles.mediaSlotEmpty}>
            {isVideo ? <VideoIcon size={20} /> : <ImageIcon size={20} />}
            <span>点击选择{isVideo ? "视频" : "图片"}</span>
          </div>
        )}

        {!disabled && (
          <Button
            type="default"
            className={styles.mediaSlotOverlayBtn}
            onClick={onPickFromLibrary}
          >
            {isVideo ? <VideoIcon size={14} /> : <ImageIcon size={14} />}
            <span>{value ? (isVideo ? "更换视频" : "更换图片") : isVideo ? "选择视频" : "选择图片"}</span>
          </Button>
        )}
      </div>

      {urlOpen && (
        <div style={{ marginTop: 8 }}>
          <Input
            size="small"
            disabled={disabled}
            value={value}
            placeholder={isVideo ? "https://...mp4" : "https://..."}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
