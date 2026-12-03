import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin-login";
import { AdminList } from "@/components/admin-list";
import { adminCookie, isAdminConfigured, isValidSession } from "@/lib/inquiries/admin-auth";
import { getInquiryStore } from "@/lib/inquiries/store";
import { getI18n } from "@/lib/i18n/server";
import styles from "../desk.module.css";

export const metadata: Metadata = { title: "Inquiries" };
export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  const { t } = await getI18n();
  if (!isAdminConfigured()) return <section className={styles.login}>
    <h1>{t("Admin access is not configured")}</h1>
    <p>{t("Set")} <code>ADMIN_PASSWORD</code> {t("to at least 12 characters on the server, then reload this page.")}</p>
  </section>;
  if (!isValidSession((await cookies()).get(adminCookie.name)?.value)) return <AdminLogin />;

  const store = getInquiryStore();
  const records = await store.list(200).catch(() => null);
  // Proxy headers are for spam triage at the storage layer, not for this queue.
  const items = records?.map(({ sourceIp: _ip, userAgent: _agent, ...item }) => item) ?? null;
  return <AdminList records={items} temporary={store.name === "memory"} />;
}
