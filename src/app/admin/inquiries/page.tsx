import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin-login";
import { AdminList } from "@/components/admin-list";
import { adminCookie, isAdminConfigured, isValidSession } from "@/lib/inquiries/admin-auth";
import { getInquiryStore } from "@/lib/inquiries/store";
import styles from "../desk.module.css";

export const metadata: Metadata = { title: '询盘管理' };
export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  if (!isAdminConfigured()) return <section className={styles.login}>
    <h1>询盘后台未启用</h1>
    <p>请联系管理员在服务器上配置至少 12 个字符的 <code>ADMIN_PASSWORD</code>，然后刷新页面。</p>
  </section>;
  if (!isValidSession((await cookies()).get(adminCookie.name)?.value)) return <AdminLogin />;

  const store = getInquiryStore();
  const records = await store.list(200).catch(() => null);
  // Proxy headers are for spam triage at the storage layer, not for this queue.
  const items = records?.map(({ sourceIp: _ip, userAgent: _agent, ...item }) => item) ?? null;
  return <AdminList records={items} temporary={store.name === "memory"} />;
}
