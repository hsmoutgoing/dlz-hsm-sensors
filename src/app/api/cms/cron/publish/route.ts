import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import { publishDueScheduledDocuments } from "@/lib/cms/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorizedForCron(request: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") ?? "";
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  const actor = await getCmsActor();
  return actor?.role === "publisher";
}

async function runPublish(request: Request) {
  if (!(await authorizedForCron(request))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const actor = (await getCmsActor()) ?? {
    id: "cms-cron",
    label: "定时发布调度器",
    role: "publisher" as const,
    source: "cron" as const,
  };
  const result = await publishDueScheduledDocuments(actor);
  for (const tag of result.revalidatedTags) {
    revalidateTag(tag, "max");
  }
  for (const p of result.paths) {
    revalidatePath(p);
  }
  if (result.publishedDocKeys.length > 0) {
    revalidatePath("/new", "layout");
  }
  return NextResponse.json({
    ok: true,
    publishedCount: result.publishedDocKeys.length,
    publishedDocKeys: result.publishedDocKeys,
  });
}

export async function POST(request: Request) {
  return runPublish(request);
}

export async function GET(request: Request) {
  return runPublish(request);
}
