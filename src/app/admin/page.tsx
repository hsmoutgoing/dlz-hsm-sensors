import { Alert, Statistic } from "antd";
import { AdminHeading, AdminQueue, ReviewLink } from "@/components/admin-ui";
import { redirect } from "next/navigation";
import { getCatalogueActor } from "@/lib/catalogue-access/session";
import { getCatalogueDatabase } from "@/lib/catalogue/database";
import { readCatalogueEntries } from "@/lib/catalogue/store";
import { listCmsDocuments } from "@/lib/cms/store";
import { getCmsDatabase } from "@/lib/cms/database";
import { cmsEditorPath } from "@/lib/cms/admin-path";
import type { CmsDocType } from "@/lib/cms/types";
import { getInquiryStore } from "@/lib/inquiries/store";
import styles from "./desk.module.css";

const eventLabels: Record<string, string> = {
  create: "新建", save: "保存草稿", submit: "提交审核", publish: "批准版本",
  reject: "退回", list: "上架", unlist: "下架", archive: "归档", restore: "恢复",
  rollback: "回滚", upload: "上传图片", "discard-draft": "删除草稿",
  schedule: "设置定时发布", "asset-update": "更新媒体", "cf-purge": "刷新缓存",
};

async function latestProductActions() {
  const database = await getCatalogueDatabase();
  return database?.query<{ sku: string; model: string; action: string; created_at: string | Date }>(
    "SELECT e.sku, p.model, e.action, e.created_at FROM catalogue_p0.events e JOIN catalogue_p0.products p ON p.sku = e.sku WHERE e.action <> 'seed' ORDER BY e.id DESC LIMIT 8",
  );
}

async function latestCmsActions() {
  const database = await getCmsDatabase();
  return database?.query<{ doc_key: string; doc_type: CmsDocType; title: string; action: string; created_at: string | Date }>(
    "SELECT e.doc_key, d.doc_type, d.title, e.action, e.created_at FROM cms_p0.events e JOIN cms_p0.documents d ON d.doc_key = e.doc_key WHERE e.action NOT IN ('seed', 'cf-purge') ORDER BY e.id DESC LIMIT 8",
  );
}

export default async function AdminPage() {
  const actor = await getCatalogueActor();
  if (!actor) redirect("/admin/catalogue/account?next=dashboard");
  const admin = actor.role === "publisher";
  const [products, docs, inquiries, productActions, cmsActions] = await Promise.all([
    readCatalogueEntries().catch(() => null),
    listCmsDocuments().catch(() => null),
    admin ? getInquiryStore().list(5).catch(() => null) : null,
    latestProductActions().catch(() => null),
    latestCmsActions().catch(() => null),
  ]);
  const recent = productActions || cmsActions ? [
    ...(productActions ?? []).map(item => ({ ...item, title: item.model, href: "/admin/catalogue?sku=" + encodeURIComponent(item.sku) })),
    ...(cmsActions ?? []).map(item => ({ ...item, href: cmsEditorPath(item.doc_type, item.doc_key) })),
  ].sort((left, right) => +new Date(right.created_at) - +new Date(left.created_at)).slice(0, 8) : null;
  const reviews = products?.filter(item => item.workflow === "review" && item.visibility !== "archived");
  const contentReviews = docs?.filter(item => item.hasSubmitted);
  const numbers = [
    ["产品", products?.filter(item => item.visibility !== "archived").length],
    ["已上架", products?.filter(item => item.visibility === "listed").length],
    ["已下架", products?.filter(item => item.visibility === "unlisted").length],
    ["待审产品", reviews?.length], ["待审网站内容", contentReviews?.length],
  ] as const;

  return <>
    <AdminHeading title="工作台" extra={admin && <ReviewLink />} />
    <div className={styles.metrics}>{numbers.map(([label, value]) =>
      <Statistic key={label} title={label} value={value ?? "不可用"} />)}</div>
    <div className={styles.workGrid}>
      <AdminQueue title="待审核" detailTitle="类型" empty="当前没有等待审核的内容。" error="审核数据暂时无法读取。"
        rows={reviews || contentReviews ? [
          ...(reviews ?? []).slice(0, 6).map(item => ({ id: item.sku, title: item.model + " " + item.name,
            href: "/admin/catalogue?sku=" + encodeURIComponent(item.sku), detail: "产品" })),
          ...(contentReviews ?? []).slice(0, 6).map(item => ({ id: item.docKey, title: item.title,
            href: admin ? "/admin/review?doc=" + encodeURIComponent(item.docKey) : cmsEditorPath(item.docType, item.docKey), detail: "网站内容" })),
        ] : null} />
      {Boolean(reviews) !== Boolean(contentReviews) && <Alert type="warning" showIcon title="部分审核数据暂时无法读取。" />}
      <AdminQueue title="最近操作" detailTitle="时间（UTC）" empty="暂无操作记录。" error="暂时无法读取操作记录。"
        rows={recent?.map((item, index) => ({ id: String(index), title: item.title + " · " + (eventLabels[item.action] ?? item.action), href: item.href,
          detail: new Date(item.created_at).toISOString().slice(0, 16).replace("T", " ") })) ?? null} />
      {admin && <AdminQueue title="最新询盘" detailTitle="关联产品" empty="暂无询盘。" error="暂时无法读取询盘。"
        rows={inquiries?.map(item => ({ id: item.id, title: item.company, href: "/admin/inquiries?ref=" + encodeURIComponent(item.id),
          detail: item.model || item.category || "一般咨询" })) ?? null} />}
    </div>
  </>;
}
