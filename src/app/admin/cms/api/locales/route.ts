import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import { CmsStoreError, getLocaleCoverageSummary } from "@/lib/cms/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    const coverage = await getLocaleCoverageSummary();
    return NextResponse.json({ ok: true, coverage });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed" },
      { status },
    );
  }
}
