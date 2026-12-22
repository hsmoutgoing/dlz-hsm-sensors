import { redirect } from "next/navigation";
import { getCmsActor } from "@/lib/cms/auth";
import { getCloudflareStackStatus } from "@/lib/cms/cloudflare-edge";
import { getCmsDatabaseMode } from "@/lib/cms/database";
import { diffCmsPayloads } from "@/lib/cms/diff";
import { getCmsDocument } from "@/lib/cms/store";
import { CmsWorkbench } from "./components/cms-workbench";

export const dynamic = "force-dynamic";

export default async function AdminCmsPage({ searchParams }: { searchParams: Promise<{ tab?: string; doc?: string }> }) {
  const actor = await getCmsActor();
  if (!actor) redirect("/admin/catalogue/account?next=cms");
  const { tab, doc } = await searchParams;
  const initialKey = typeof doc === "string" && /^[a-z0-9_:-]{1,180}$/.test(doc) ? doc : undefined;
  const initialHomeDoc = await getCmsDocument("page:home").catch(() => null);
  const cloudflare = getCloudflareStackStatus(getCmsDatabaseMode(), Boolean(initialHomeDoc));
  const working = initialHomeDoc?.submitted ?? initialHomeDoc?.draft ?? null;
  const initialHomeDiff =
    working && initialHomeDoc?.published
      ? diffCmsPayloads(initialHomeDoc.published.payload, working.payload)
      : [];

  return (
    <CmsWorkbench
      key={(tab ?? "home") + ":" + initialKey}
      initialKey={initialKey}
      initialActor={actor}
      initialCloudflare={cloudflare}
      initialHomeDoc={initialHomeDoc}
      initialHomeDiff={initialHomeDiff}
    />
  );
}
