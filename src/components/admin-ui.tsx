"use client";

import { Alert, Button, Card, Empty, Table, Typography } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import styles from "@/app/admin/desk.module.css";
import { useAdminLeave } from "./admin-workspace";

export function AdminHeading({ title, description, extra }: { title: string; description?: string; extra?: ReactNode }) {
  return <header className={styles.heading}>
    <div>
      <Typography.Title level={1} className={styles.pageTitle}>{title}</Typography.Title>
      {description && <Typography.Text type="secondary">{description}</Typography.Text>}
    </div>
    {extra}
  </header>;
}

export function ReviewLink() {
  const confirmLeave = useAdminLeave();
  const router = useRouter();
  return <Button type="primary" onClick={() => { if (confirmLeave()) router.push('/admin/review'); }}>打开审核中心</Button>;
}

export type AdminQueueRow = { id: string; title: string; href: string; detail: string };

export function AdminQueue({ title, rows, detailTitle, empty, error }: {
  title: string; rows: AdminQueueRow[] | null; detailTitle: string; empty: string; error: string;
}) {
  const confirmLeave = useAdminLeave();
  return <Card size="small" title={<Typography.Title level={2} className={styles.queueTitle}>{title}</Typography.Title>}>
    {rows ? <Table<AdminQueueRow> size="small" rowKey="id" dataSource={rows} tableLayout="fixed"
      pagination={rows.length > 10 ? { pageSize: 10, showSizeChanger: false, size: "small" } : false}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} /> }}
      columns={[
        { title: "名称", dataIndex: "title", render: (title, row) => <Link href={row.href} prefetch={false}
          onNavigate={event => { if (!confirmLeave()) event.preventDefault(); }}>{title}</Link> },
        { title: detailTitle, dataIndex: "detail", width: "38%", render: detail => <Typography.Text type="secondary">{detail}</Typography.Text> },
      ]} /> : <Alert type="warning" showIcon title={error} />}
  </Card>;
}
