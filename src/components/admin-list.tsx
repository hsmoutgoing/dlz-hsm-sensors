"use client";

import { Alert, Button, Descriptions, Drawer, Empty, Input, Select, Table, Tag } from "antd";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveInquiryStatus } from "@/app/admin/inquiries/actions";
import styles from "@/app/admin/desk.module.css";
import { useLocale, useTranslations } from "@/lib/i18n/client";
import type { InquiryRecord, InquiryStatus } from "@/lib/inquiries/store";

type Item = Omit<InquiryRecord, "sourceIp" | "userAgent">;
const statuses: Record<InquiryStatus, [string, string]> = {
  new: ["New", "blue"], quoted: ["Quoted", "gold"], replied: ["Replied", "cyan"],
  closed: ["Closed", "default"], spam: ["Spam", "red"],
};
const intents: Record<string, string> = {
  quote: "Quote request", custom: "Custom build", datasheet: "Datasheet", support: "Technical support", other: "Other",
};

export function AdminList({ records, temporary }: { records: readonly Item[] | null; temporary: boolean }) {
  const tx = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [intent, setIntent] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedId, select] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  const selected = records?.find(item => item.id === selectedId);
  const needle = query.trim().toLowerCase();
  const visible = (records ?? []).filter(r => (status === "all" || status === r.status) && (intent === "all" || intent === r.intent) &&
    (!needle || [r.company, r.name, r.email, r.model, r.category, r.id, r.message, r.country].some(text => text.toLowerCase().includes(needle))));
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
    <header className={styles.heading}><div><h1>{tx("Inbound inquiries")}</h1>
      <p>{tx("Review the latest 200 submissions, newest first.")}</p></div>
      <Button onClick={refresh} loading={refreshing}>{tx("Refresh list")}</Button>
    </header>
    {temporary && <Alert type="warning" showIcon title={tx("Temporary storage")} description={tx("Submissions stay in this server’s memory and are lost on restart. Configure Supabase for persistent storage.")} />}
    {records === null ? <div className={styles.loadError}><Alert type="error" showIcon title={tx("Could not load inquiries.")} description={tx("Check the storage connection, then refresh the list.")} /></div> :
      <section className={styles.sheet} aria-label={tx("Inquiry queue")}>
        <div className={styles.filters}>
          <div><label htmlFor="desk-search">{tx("Search inquiries")}</label>
            <Input id="desk-search" placeholder={tx("Company, contact, model or reference")} allowClear value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} /></div>
          <div><label htmlFor="desk-status">{tx("Status")}</label><Select id="desk-status" value={status} options={[{ value: "all", label: tx("All statuses") }, ...statusOptions]} onChange={v => { setStatus(v); setPage(1); }} /></div>
          <div><label htmlFor="desk-intent">{tx("Request type")}</label><Select id="desk-intent" value={intent} options={[{ value: "all", label: tx("All types") }, ...Object.entries(intents).map(([value, label]) => ({ value, label: tx(label) }))]} onChange={v => { setIntent(v); setPage(1); }} /></div>
        </div>
        <p className={styles.resultCount} aria-live="polite">{tx("Showing {shown} of {total} inquiries", { shown: visible.length, total: records.length })}</p>
        {!visible.length ? empty : <Table<Item> rowKey="id" dataSource={visible} tableLayout="fixed" size="middle"
          pagination={{ current: Math.min(page, Math.max(1, Math.ceil(visible.length / 15))), pageSize: 15, hideOnSinglePage: true, showSizeChanger: false, onChange: setPage }}
          columns={[
            { title: tx("Company / contact"), width: "28%", render: (_, r) => <><button className={styles.recordLink} onClick={() => { select(r.id); setError(""); }}>{r.company}</button><span className={styles.secondary}>{r.name}</span></> },
            { title: tx("Request type"), width: "21%", render: (_, r) => tx(intents[r.intent] ?? r.intent) },
            { title: tx("Model / family"), width: "19%", render: (_, r) => <>{r.model || r.category || "—"}{r.model && <span className={styles.secondary}>{r.category}</span>}</> },
            { title: tx("Received (UTC)"), width: "19%", render: (_, r) => <time dateTime={r.createdAt}>{received(r.createdAt)}</time> },
            { title: tx("Status"), render: (_, r) => <Tag color={statuses[r.status]?.[1]}>{tx(statuses[r.status]?.[0] ?? r.status)}</Tag> },
          ]} />}
      </section>}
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
