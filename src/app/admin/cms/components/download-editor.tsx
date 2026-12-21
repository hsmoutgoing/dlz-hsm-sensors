"use client";

import { Button, Input, Select, Space } from "antd";
import { useState } from "react";
import type { ProductDownloadDoc } from "@/lib/new-fresh/subpages-data";
import type { CmsArticlePayload } from "@/lib/cms/types";
import { AssetPickerModal } from "./asset-picker-modal";
import styles from "../cms.module.css";

type Attachment = CmsArticlePayload["downloads"][number];
type Props = { disabled: boolean } & (
  | { product: true; items: readonly ProductDownloadDoc[]; onChange: (items: ProductDownloadDoc[]) => void }
  | { product: false; items: readonly Attachment[]; onChange: (items: Attachment[]) => void }
);

const categories = [
  { label: "数据表", value: "Data sheet" }, { label: "说明书", value: "Manual" },
  { label: "证书", value: "Certificate" }, { label: "图纸", value: "Drawing" },
  { label: "宣传册", value: "Brochure" },
];

export function DownloadEditor(props: Props) {
  const [open, setOpen] = useState(false);
  const attachments = props.items.filter(item => item.assetId);
  function update(id: string, patch: Partial<ProductDownloadDoc & Attachment> | null) {
    if (props.product) {
      props.onChange(props.items.flatMap(item => item.assetId !== id ? [item] : patch ? [{ ...item, ...patch }] : []));
    } else {
      props.onChange(props.items.flatMap(item => item.assetId !== id ? [item] : patch ? [{ ...item, ...patch }] : []));
    }
  }
  return (
    <div className={styles.fieldGroup}>
      <div className={styles.fieldLabelRow}>下载资料</div>
      <p>从媒体库关联 PDF。仅管理员设为公开的文件会随页面发布，文件大小自动读取。</p>
      {attachments.map(item => (
        <Space key={item.assetId} orientation="vertical" style={{ width: "100%", marginBottom: 16 }}>
          <Input aria-label="资料标题" disabled={props.disabled} maxLength={140}
            value={"title" in item ? item.title : item.label}
            onChange={event => update(item.assetId!, props.product ? { title: event.target.value } : { label: event.target.value })} />
          {"category" in item && <>
            <Space wrap>
              <Select aria-label="资料类型" style={{ width: 110 }} disabled={props.disabled} options={categories}
                value={item.category} onChange={category => update(item.assetId!, { category })} />
              <Input aria-label="资料语言" placeholder="资料语言" disabled={props.disabled} maxLength={40}
                value={item.language} onChange={event => update(item.assetId!, { language: event.target.value })} />
            </Space>
            <Input.TextArea aria-label="资料说明" placeholder="资料说明" disabled={props.disabled} maxLength={360}
              value={item.summary} onChange={event => update(item.assetId!, { summary: event.target.value })} />
          </>}
          <Space>
            <Button href={"/admin/cms/api/assets/" + item.assetId} target="_blank">预览 PDF</Button>
            <Button disabled={props.disabled} onClick={() => update(item.assetId!, null)}>移除关联</Button>
          </Space>
        </Space>
      ))}
      <Button disabled={props.disabled || attachments.length >= (props.product ? 24 : 10)} onClick={() => setOpen(true)}>关联 PDF</Button>
      <AssetPickerModal open={open} kind="document" onCancel={() => setOpen(false)} onSelect={(_, asset) => {
        if (attachments.some(item => item.assetId === asset.id)) return;
        const title = asset.filename.slice(0, 140);
        const size = asset.bytes + " B";
        if (props.product) {
          props.onChange([...props.items.filter(item => item.assetId), {
            assetId: asset.id, id: asset.id, category: "Data sheet", title, summary: title,
            language: "English", date: asset.createdAt.slice(0, 10), size, format: "PDF",
          }]);
        } else {
          props.onChange([...props.items.filter(item => item.assetId), { assetId: asset.id, label: title, size }]);
        }
      }} />
    </div>
  );
}
