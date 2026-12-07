import Link from "next/link";
import { getCmsSessionInfo } from "@/lib/cms/auth";
import { getCloudflareStackStatus } from "@/lib/cms/cloudflare-edge";
import { getCmsDatabaseMode } from "@/lib/cms/database";
import { diffCmsPayloads } from "@/lib/cms/diff";
import { getCmsDocument } from "@/lib/cms/store";
import { CmsWorkbench } from "./components/cms-workbench";

export const dynamic = "force-dynamic";

export default async function AdminCmsPage() {
  const session = await getCmsSessionInfo();
  const cloudflare = getCloudflareStackStatus(getCmsDatabaseMode());

  if (!session.actor) {
    return (
      <div
        style={{
          maxWidth: 480,
          margin: "80px auto",
          padding: 32,
          background: "#ffffff",
          border: "1px solid #d0dce5",
          borderRadius: 10,
        }}
      >
        <h1 style={{ fontSize: 22, margin: "0 0 10px" }}>
          HSM 官网 CMS 工作台需要登录
        </h1>
        <p style={{ color: "#4b5c6b", lineHeight: 1.6, marginBottom: 20 }}>
          {session.requiresAdminSignIn
            ? "请先通过管理员入口登录（共享 /admin 安全会话），即可进入官网 CMS 可视化编排器与 Cloudflare R2 媒体库。"
            : "当前云端部署尚未配置 ADMIN_PASSWORD，出于安全考虑已默认关闭访问。"}
        </p>
        <Link
          href="/admin/inquiries"
          style={{
            display: "inline-block",
            padding: "9px 18px",
            background: "#0062ff",
            color: "#ffffff",
            borderRadius: 6,
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          前往管理员登录 →
        </Link>
      </div>
    );
  }

  const initialHomeDoc = await getCmsDocument("page:home").catch(() => null);
  const working = initialHomeDoc?.submitted ?? initialHomeDoc?.draft ?? null;
  const initialHomeDiff =
    working && initialHomeDoc?.published
      ? diffCmsPayloads(initialHomeDoc.published.payload, working.payload)
      : [];

  return (
    <CmsWorkbench
      initialActor={session.actor}
      sandboxMode={session.sandboxMode}
      initialCloudflare={cloudflare}
      initialHomeDoc={initialHomeDoc}
      initialHomeDiff={initialHomeDiff}
    />
  );
}
