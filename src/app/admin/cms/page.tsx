import { redirect } from "next/navigation";
import { getCmsActor } from "@/lib/cms/auth";
import { getCloudflareStackStatus } from "@/lib/cms/cloudflare-edge";
import { getCmsDatabaseMode } from "@/lib/cms/database";
import { diffCmsPayloads } from "@/lib/cms/diff";
import { getCmsDocument } from "@/lib/cms/store";
import { CmsWorkbench } from "./components/cms-workbench";

export const dynamic = "force-dynamic";

export default async function AdminCmsPage() {
  const actor = await getCmsActor();
  if (!actor) redirect("/admin/catalogue/account?next=cms");
  const initialHomeDoc = await getCmsDocument("page:home").catch(() => null);
  const cloudflare = getCloudflareStackStatus(getCmsDatabaseMode(), Boolean(initialHomeDoc));
  const working = initialHomeDoc?.submitted ?? initialHomeDoc?.draft ?? null;
  const initialHomeDiff =
    working && initialHomeDoc?.published
      ? diffCmsPayloads(initialHomeDoc.published.payload, working.payload)
      : [];

  return (
    <CmsWorkbench
      initialActor={actor}
      initialCloudflare={cloudflare}
      initialHomeDoc={initialHomeDoc}
      initialHomeDiff={initialHomeDiff}
    />
  );
}
