import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import { listAvailableCatalogueSkus } from "@/lib/cms/pim-bridge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const skus = await listAvailableCatalogueSkus("en");
  return NextResponse.json({ ok: true, count: skus.length, skus });
}
