"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getCmsActor } from "@/lib/cms/auth";
import { affectedTagsAndPaths, CmsStoreError, executeCmsCommand } from "@/lib/cms/store";

export async function reviewCmsSubmission(form: FormData) {
  const actor = await getCmsActor();
  if (!actor) redirect("/admin/catalogue/account?next=review");
  if (actor.role !== "publisher") redirect("/admin");
  const docKey = form.get("doc");
  const expectedHead = form.get("head");
  const expectedSubmission = form.get("revision");
  const action = form.get("action");
  const reason = form.get("reason");
  if (typeof docKey !== "string" || typeof expectedHead !== "string" || typeof expectedSubmission !== "string") redirect("/admin/review?result=invalid");
  if (action !== "publish" && (action !== "reject" || typeof reason !== "string" || !reason.trim())) {
    redirect(`/admin/review?doc=${encodeURIComponent(docKey)}&result=reason`);
  }

  try {
    const result = await executeCmsCommand({ actor, docKey, command: action === "publish"
      ? { action, expectedHead, expectedSubmission }
      : { action: "reject", expectedHead, expectedSubmission, reason: String(reason) } });
    for (const tag of result.revalidatedTags) revalidateTag(tag, "max");
    if (result.revalidatedTags.length) {
      const { document } = result;
      for (const path of affectedTagsAndPaths(document.docType, document.slug, docKey).paths) revalidatePath(path);
      revalidatePath("/new", "layout");
    }
  } catch (error) {
    const code = error instanceof CmsStoreError && error.status === 409 ? "conflict" : "error";
    redirect(`/admin/review?doc=${encodeURIComponent(docKey)}&result=${code}`);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/cms");
  redirect(`/admin/review?result=${action}`);
}
