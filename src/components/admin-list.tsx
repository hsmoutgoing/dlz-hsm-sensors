"use client";

import { Alert, Button, Card, Descriptions, Drawer, Empty, Input, Select, Table, Tabs, Tag } from "antd";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveInquiryStatus } from "@/app/admin/inquiries/actions";
import styles from "@/app/admin/desk.module.css";
import { useLocale, useTranslations } from "@/lib/i18n/client";
import type { InquiryRecord, InquiryStatus } from "@/lib/inquiries/store";
import { RefreshIcon, SearchIcon } from "@/app/admin/cms/components/cms-icons";
import { AdminHeading } from "./admin-ui";

type Item = Omit<InquiryRecord, "sourceIp" | "userAgent">;
const statuses: Record<InquiryStatus, [string, string]> = {
  new: ["New", "blue"], quoted: ["Quoted", "gold"], replied: ["Replied", "cyan"],
  closed: ["Closed", "default"], spam: ["Spam", "red"],
};
const intents: Record<string, string> = {
  quote: "Quote request", custom: "Custom build", datasheet: "Datasheet", support: "Technical support", other: "Other",
};

export function AdminList({ records, temporary, reference }: { records: readonly Item[] | null; temporary: boolean; reference?: string }) {
  const tx = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [intent, setIntent] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedId, select] = useState<string | null>(reference ?? null);
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  const selected = records?.find(item => item.id === selectedId);
  const needle = query.trim().toLowerCase();
  const matches = (records ?? []).filter(r => (intent === "all" || intent === r.intent) &&
    (!needle || [r.company, r.name, r.email, r.model, r.category, r.id, r.message, r.country].some(text => text.toLowerCase().includes(needle))));
  const visible = status === "all" ? matches : matches.filter(item => item.status === status);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
  const received = (iso: string) => Number.isFinite(Date.parse(iso)) ? date.format(new Date(iso)) : "—";
  const statusOptions = Object.entries(statuses).map(([value, [name]]) => ({ value, label: tx(name) }));
  const refresh = () => startRefresh(() => router.refresh());
  function reset() { setQuery(""); setStatus("all"); setIntent("all"); setPage(1); }
  function changeStatus(value: InquiryStatus) {
    if (!selected || saving) return;
    const id = selected.id;
    setError("");
    startSaving(async () => {
      try {
        const result = await saveInquiryStatus(id, value);
        if (result === "unauthorized") { window.location.reload(); return; }
        if (result !== "saved") throw new Error();
      } catch { setError("Status not saved. Check the connection and try again."); }
    });
  }
  const empty = <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={
    <div><strong>{tx(records?.length ? "No matching inquiries" : "No inquiries yet.")}</strong>
      <p>{tx(records?.length ? "Try a different search or clear the filters." : "Submissions from the contact form will appear here.")}</p></div>
  }>{Boolean(records?.length) && <Button onClick={reset}>{tx("Clear filters")}</Button>}</Empty>;

  return <>
    <AdminHeading title="客户询盘" extra={<Button icon={<RefreshIcon size={15} />} onClick={refresh} loading={refreshing}>{tx("Refresh list")}</Button>} />
    {temporary && <Alert type="warning" className={styles.storageNotice} showIcon title="本地临时存储，服务重启后询盘会丢失。" />}
    {records === null ? <div className={styles.loadError}><Alert type="error" showIcon title={tx("Could not load inquiries.")} description={tx("Check the storage connection, then refresh the list.")} /></div> :
      <Card className={styles.sheet} aria-label={tx("Inquiry queue")}>
        <Tabs activeKey={status} onChange={value => { setStatus(value); setPage(1); }}
          items={[{ value: "all", label: "全部" }, ...statusOptions].map(({ value, label }) => ({
            key: value, label: <>{label}<span className={styles.tabCount}>{value === "all" ? matches.length : matches.filter(item => item.status === value).length}</span></>,
          }))} />
        <div className={styles.filters}>
          <Input prefix={<SearchIcon size={16} />} aria-label={tx("Search inquiries")} placeholder={tx("Company, contact, model or reference")} allowClear value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} />
          <Select aria-label={tx("Request type")} value={intent} options={[{ value: "all", label: tx("All types") }, ...Object.entries(intents).map(([value, label]) => ({ value, label: tx(label) }))]} onChange={value => { setIntent(value); setPage(1); }} />
          <span className={styles.resultCount} aria-live="polite">{records.length === 200 && '最近 200 条 · '}显示 {visible.length} 条</span>
        </div>
        <div key={status} className={styles.pageChange}>
          {!visible.length ? empty : <Table<Item> rowKey="id" dataSource={visible} tableLayout="fixed" size="middle"
            pagination={{ current: Math.min(page, Math.max(1, Math.ceil(visible.length / 15))), pageSize: 15, hideOnSinglePage: true, showSizeChanger: false, onChange: setPage }}
            columns={[
              { title: tx("Company / contact"), width: "28%", render: (_, r) => <><Button type="link" className={styles.recordLink} onClick={() => { select(r.id); setError(""); }}>{r.company}</Button><span className={styles.secondary}>{[r.name, r.country].filter(Boolean).join(" · ")}</span></> },
              { title: tx("Request type"), width: "25%", render: (_, item) => <>{tx(intents[item.intent] ?? item.intent)}<span className={styles.excerpt}>{item.message}</span></> },
              { title: tx("Model / family"), width: "16%", render: (_, r) => <>{r.model || r.category || "—"}{r.model && <span className={styles.secondary}>{r.category}</span>}</> },
              { title: tx("Received (UTC)"), width: "19%", render: (_, r) => <time dateTime={r.createdAt}>{received(r.createdAt)}</time> },
              { title: tx("Status"), render: (_, r) => <Tag color={statuses[r.status]?.[1]}>{tx(statuses[r.status]?.[0] ?? r.status)}</Tag> },
            ]} />}
        </div>
      </Card>}
    <Drawer open={!!selected} title={tx("Inquiry details")} size="min(540px, 100vw)" onClose={() => { if (!saving) select(null); }} destroyOnHidden>
      {selected && <div className={styles.detail}>
        <h2>{selected.company}</h2>
        <p>{tx(intents[selected.intent] ?? selected.intent)}</p>
        <Descriptions column={1} size="small" items={[
          { label: tx("Contact"), children: selected.name },
          { label: tx("Email"), children: <a href={`mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent(`Re: inquiry ${selected.id.slice(0, 8)}`)}`}>{selected.email}</a> },
          { label: tx("Phone"), children: selected.phone || "—" }, { label: tx("Country"), children: selected.country || "—" },
          { label: tx("Model"), children: selected.model || "—" }, { label: tx("Product family"), children: selected.category || "—" },
          { label: tx("Quantity"), children: selected.quantity || "—" }, { label: tx("Received (UTC)"), children: received(selected.createdAt) },
          { label: tx("Reference"), children: <code>{selected.id}</code> },
        ].map((item, key) => ({ key, ...item }))} />
        <h3>{tx("Original message")}</h3><p className={styles.message}>{selected.message}</p>
        <label htmlFor="detail-status">{tx("Inquiry status")}</label>
        <Select id="detail-status" value={selected.status} onChange={changeStatus} options={statusOptions} loading={saving} disabled={saving} />
        {error && <Alert showIcon type="error" title={tx(error)} />}
      </div>}
    </Drawer>
  </>;
}
