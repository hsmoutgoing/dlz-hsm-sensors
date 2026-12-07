import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import { CmsStoreError, updateCmsAsset } from "@/lib/cms/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  let body: {
    focalX?: number;
    focalY?: number;
    altDefault?: string;
    visibility?: "private" | "public";
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const asset = await updateCmsAsset({
      id,
      focalX: body.focalX,
      focalY: body.focalY,
      altDefault: body.altDefault,
      visibility: body.visibility,
      actor,
    });
    return NextResponse.json({ ok: true, asset });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Failed to update asset";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
