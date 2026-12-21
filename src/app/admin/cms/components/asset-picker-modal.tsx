"use client";

import { Empty, Modal, Segmented, Space } from "antd";
import { useEffect, useState } from "react";
import type { CmsAsset, CmsAssetKind, CmsImagePreset } from "@/lib/cms/types";
import styles from "../cms.module.css";

interface AssetPickerModalProps {
  open: boolean;
  kind?: CmsAssetKind;
  defaultPreset?: CmsImagePreset;
  onCancel: () => void;
  onSelect: (url: string, asset: CmsAsset) => void;
}

export function AssetPickerModal({
  open,
  kind = "image",
  defaultPreset = "16x9-L",
  onCancel,
  onSelect,
}: AssetPickerModalProps) {
  const [loading, setLoading] = useState(false);
  const [assets, setAssets] = useState<CmsAsset[]>([]);
  const [preset, setPreset] = useState<CmsImagePreset>(defaultPreset);

  useEffect(() => {
    if (!open) return;
    setPreset(defaultPreset);
    setLoading(true);
    fetch(`/admin/cms/api/assets?kind=${kind}`)
      .then((r) => r.json())
      .then((json: { ok?: boolean; assets?: CmsAsset[] }) => {
        setAssets(json.assets ?? []);
      })
      .finally(() => setLoading(false));
  }, [open, kind, defaultPreset]);

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      width={720}
      title={kind === "document" ? "选择 PDF 资料" : kind === "video" ? "选择视频素材" : "选择图片素材"}
    >
      <Space orientation="vertical" style={{ width: "100%" }} size={16}>
        {kind === "image" && (
          <Segmented
            size="small"
            value={preset}
            onChange={(v) => setPreset(v as CmsImagePreset)}
            options={[
              { label: "16:9 横图", value: "16x9-L" },
              { label: "3:4 竖图", value: "3x4-L" },
              { label: "1:1 方图", value: "1x1-L" },
              { label: "原图", value: "original" },
            ]}
          />
        )}

        {loading ? (
          <div className={styles.assetGrid}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className={styles.skeletonBar} style={{ height: 132 }} />
            ))}
          </div>
        ) : assets.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="媒体库还没有此类文件，请先前往左侧「媒体库」上传"
          />
        ) : (
          <div className={styles.assetGrid}>
            {assets.map((asset) => {
              const targetUrl = asset.urls[preset] || asset.urls.original;
              return (
                <button
                  key={asset.id}
                  type="button"
                  className={styles.assetTile}
                  onClick={() => {
                    onSelect(targetUrl, asset);
                    onCancel();
                  }}
                >
                  <div className={styles.assetThumbBox}>
                    {asset.kind === "image" ? (
                      <img src={asset.urls.thumb} alt={asset.altDefault} />
                    ) : (
                      <span>{asset.kind === "video" ? "VIDEO" : asset.visibility === "private" ? "PDF · 私有" : "PDF · 公开"}</span>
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
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Space>
    </Modal>
  );
}
