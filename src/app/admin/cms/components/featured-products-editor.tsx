"use client";

import { Alert, Button, Card, Input, Select, Space } from "antd";
import { useEffect, useState } from "react";
import { categories } from "@/lib/categories";
import type { CatalogueCategoryDisplay, FeaturedProduct } from "@/lib/cms/featured";
import type { CmsAssetKind, CmsDocumentSummary, CmsLinkedCatalogueModel } from "@/lib/cms/types";
import { MediaSlotPicker } from "./media-slot-picker";

export function FeaturedProductsEditor({ features, categoryDisplay, onFeatures, onCategories, openMedia, locked }: {
  features: FeaturedProduct[];
  categoryDisplay?: CatalogueCategoryDisplay[];
  onFeatures: (value: FeaturedProduct[]) => void;
  onCategories: (value: CatalogueCategoryDisplay[] | undefined) => void;
  openMedia: (kind: CmsAssetKind, pick: (url: string) => void) => void;
  locked: boolean;
}) {
  const [options, setOptions] = useState<{ label: string; value: string }[]>([]);
  const [error, setError] = useState(false);
  const [target, setTarget] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const [products, series] = await Promise.all(["catalogue-skus", "documents?docType=product_line"].map(async path => {
          const response = await fetch("/admin/cms/api/" + path, { signal: controller.signal });
          if (!response.ok) throw new Error();
          return response.json();
        }));
        setOptions([
          ...(products.skus as CmsLinkedCatalogueModel[]).map(model => ({ label: model.model + " · " + model.name, value: "model:" + model.sku })),
          ...(series.documents as CmsDocumentSummary[]).filter(item => item.listed).map(item => ({ label: "系列 · " + item.title, value: "series:" + item.slug })),
        ]);
      } catch { if (!controller.signal.aborted) setError(true); }
    }
    void load();
    return () => controller.abort();
  }, []);
  const categoryRows = [
    ...(categoryDisplay ?? []),
    ...categories.filter(category => !categoryDisplay?.some(item => item.slug === category.slug))
      .map(category => ({ slug: category.slug, labelEn: category.shortName, labelZh: categoryNames[category.slug] })),
  ];
  function move<Item>(items: readonly Item[], index: number, step: number) {
    const next = [...items];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    return next;
  }
  function patch(index: number, delta: Partial<FeaturedProduct>) {
    onFeatures(features.map((item, position) => position === index ? { ...item, ...delta } : item));
  }
  return <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
    {error && <Alert type="error" title="无法加载型号或系列，请刷新后重试。" />}
    <Alert type="info" title="保存草稿、审核发布后，主推内容才会生效。已下架目标不会显示。排期按设置设备的本地时区填写。" />
    <Space wrap>
      <Select showSearch={{ optionFilterProp: "label" }} placeholder="选择已上市型号或系列" aria-label="主推型号或系列"
        options={options.filter(option => !features.some(item => item.target === option.value))}
        style={{ minWidth: 220 }} disabled={locked || features.length >= 6} value={target} onChange={setTarget} />
      <Button disabled={locked || !target || features.length >= 6} onClick={() => {
        if (!target) return;
        onFeatures([...features, { target, titleZh: "", titleEn: "", summaryZh: "", summaryEn: "", imageSrc: "", videoSrc: "", start: "", end: "" }]);
        setTarget(undefined);
      }}>加入主推</Button>
    </Space>
    {features.map((item, index) => <Card key={item.target} size="small" title={options.find(option => option.value === item.target)?.label ?? item.target}
      extra={<Space wrap><Button size="small" disabled={locked || index === 0} onClick={() => onFeatures(move(features, index, -1))}>上移</Button>
        <Button size="small" disabled={locked || index === features.length - 1} onClick={() => onFeatures(move(features, index, 1))}>下移</Button>
        <Button size="small" danger disabled={locked} onClick={() => onFeatures(features.filter(feature => feature.target !== item.target))}>移除</Button></Space>}>
      <Space orientation="vertical" style={{ width: "100%" }}>
        {([["titleZh", "中文标题", 120], ["titleEn", "英文标题", 120], ["summaryZh", "中文简介", 300], ["summaryEn", "英文简介", 300]] as const).map(([key, label, max]) => <label key={key}>{label}
          <Input disabled={locked} maxLength={max} placeholder="留空使用已发布内容" value={item[key]} onChange={event => patch(index, { [key]: event.target.value })} />
        </label>)}
        <Space wrap>{([["start", "展示开始"], ["end", "展示结束"]] as const).map(([key, label]) => <label key={key}>{label}
          <Input type="datetime-local" disabled={locked} value={localDate(item[key])} onChange={event => patch(index, { [key]: event.target.value ? new Date(event.target.value).toISOString() : "" })} />
        </label>)}</Space>
        <MediaSlotPicker label="主推封面" value={item.imageSrc} disabled={locked} onChange={imageSrc => patch(index, { imageSrc })} onPickFromLibrary={() => openMedia("image", imageSrc => patch(index, { imageSrc }))} />
        <MediaSlotPicker label="主推视频（可选）" kind="video" value={item.videoSrc} disabled={locked} onChange={videoSrc => patch(index, { videoSrc })} onPickFromLibrary={() => openMedia("video", videoSrc => patch(index, { videoSrc }))} />
      </Space>
    </Card>)}
    <Card size="small" title="产品中心分类名称与排序" extra={<Button disabled={locked || !categoryDisplay} onClick={() => onCategories(undefined)}>恢复默认</Button>}>
      <Space orientation="vertical" style={{ width: "100%" }}>
        {categoryRows.map((row, index) => <Space key={row.slug} wrap>
          <Input aria-label={row.slug + " 中文分类名"} value={row.labelZh} disabled={locked} maxLength={40} onChange={event => onCategories(categoryRows.map(item => item.slug === row.slug ? { ...item, labelZh: event.target.value } : item))} />
          <Input aria-label={row.slug + " 英文分类名"} value={row.labelEn} disabled={locked} maxLength={40} onChange={event => onCategories(categoryRows.map(item => item.slug === row.slug ? { ...item, labelEn: event.target.value } : item))} />
          <Button size="small" disabled={locked || index === 0} onClick={() => onCategories(move(categoryRows, index, -1))}>上移</Button>
          <Button size="small" disabled={locked || index === categoryRows.length - 1} onClick={() => onCategories(move(categoryRows, index, 1))}>下移</Button>
        </Space>)}
      </Space>
    </Card>
  </Space>;
}

const categoryNames = { flow: "流量传感", level: "液位物位", pressure: "压力变送", temperature: "温度测控", gas: "气体与激光安全", analytical: "水质分析", displacement: "位移测量", ultrasonic: "超声波", vibration: "温振传感", iot: "工业物联网", motion: "运动与电能" };

function localDate(iso: string) {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
