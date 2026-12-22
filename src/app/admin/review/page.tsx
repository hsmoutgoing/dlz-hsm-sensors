import Link from "next/link";
import { Alert, Button, Card, Input, Table } from "antd";
import { AdminHeading, AdminQueue } from "@/components/admin-ui";
import { redirect } from "next/navigation";
import { getCatalogueActor } from "@/lib/catalogue-access/session";
import { readCatalogueEntries } from "@/lib/catalogue/store";
import { diffCmsPayloads } from "@/lib/cms/diff";
import { getCmsDocument, listCmsDocuments } from "@/lib/cms/store";
import styles from "../desk.module.css";
import { reviewCmsSubmission } from "./actions";

const messages: Record<string, string> = {
  publish: "网站内容已发布。", reject: "已退回编辑修改。", reason: "请填写退回理由。",
  conflict: "待审版本已变化。请重新核对当前版本。", error: "无法完成审核操作，请刷新后核对状态。", invalid: "缺少审核所需的版本信息。",
};

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ doc?: string; result?: string }> }) {
  const actor = await getCatalogueActor();
  if (!actor) redirect("/admin/catalogue/account?next=review");
  if (actor.role !== "publisher") redirect("/admin");
  const { doc, result } = await searchParams;
  const [products, content] = await Promise.all([readCatalogueEntries().catch(() => null), listCmsDocuments().catch(() => null)]);
  const pendingProducts = products?.filter(item => item.workflow === "review" && item.visibility !== "archived");
  const pendingContent = content?.filter(item => item.hasSubmitted);
  const selected = typeof doc === "string" && pendingContent?.some(item => item.docKey === doc) ? await getCmsDocument(doc).catch(() => null) : null;
  const submitted = selected?.submitted;
  const changes = submitted ? diffCmsPayloads(selected?.published?.payload ?? {}, submitted.payload) : [];

  return <>
    <AdminHeading title="审核中心" description="核对待审版本，再批准或退回修改。" />
    {typeof result === "string" && Object.hasOwn(messages, result) && <Alert className={styles.reviewNotice} showIcon type={result === "publish" || result === "reject" ? "success" : "warning"} title={messages[result]} />}
    <div className={styles.workGrid}>
      <AdminQueue title="产品待审" detailTitle="类型" empty="暂无待审产品。" error="暂时无法读取产品库。"
        rows={pendingProducts?.map(item => ({ id: item.sku, title: item.model + " " + item.name,
          href: "/admin/catalogue?sku=" + encodeURIComponent(item.sku), detail: "产品" })) ?? null} />
      <AdminQueue title="网站内容待审" detailTitle="类型" empty="暂无待审网站内容。" error="暂时无法读取网站内容。"
        rows={pendingContent?.map(item => ({ id: item.docKey, title: item.title,
          href: "/admin/review?doc=" + encodeURIComponent(item.docKey) + "#review-detail", detail: "网站内容" })) ?? null} />
    </div>
    {selected && submitted && <Card id="review-detail" className={styles.reviewCard} title={<h2>{selected.title}</h2>}>
      <p>提交人 {submitted.actor.label} · {changes.length}{changes.length === 120 ? "+" : ""} 处变更</p>
      {changes.length > 0 && <Table rowKey="path" dataSource={changes} pagination={false} size="small" tableLayout="fixed" columns={[
        { title: "字段", dataIndex: "path", width: "26%", rowScope: "row" },
        { title: "当前版本", dataIndex: "before" }, { title: "待审版本", dataIndex: "after" },
      ]} />}
      <Link href={`/admin/cms/preview?docKey=${encodeURIComponent(selected.docKey)}&rev=${submitted.id}`} target="_blank" rel="noreferrer">预览待审版本</Link>
      <form action={reviewCmsSubmission} className={styles.reviewForm}>
        <input type="hidden" name="doc" value={selected.docKey} />
        <input type="hidden" name="head" value={selected.head} />
        <input type="hidden" name="revision" value={submitted.id} />
        <label>退回理由<Input name="reason" maxLength={500} /></label>
        <Button htmlType="submit" name="action" value="reject">退回修改</Button>
        <Button htmlType="submit" type="primary" name="action" value="publish">批准并发布</Button>
      </form>
    </Card>}
  </>;
}
