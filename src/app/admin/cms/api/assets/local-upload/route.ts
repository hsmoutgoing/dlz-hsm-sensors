import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import {
  isCloudflareR2Configured,
  putR2Object,
  verifyLocalPresignToken,
} from "@/lib/cms/cloudflare-r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Local R2 Mirror presigned PUT target (active only when Cloudflare R2 env vars
 * are not configured yet). Mirrors Cloudflare R2 browser direct PUT 1:1.
 */
export async function PUT(request: Request) {
  if (isCloudflareR2Configured()) {
    return NextResponse.json(
      { ok: false, error: "Cloudflare R2 is active; upload directly to R2." },
      { status: 400 },
    );
  }
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(request.url);
  const key = url.searchParams.get("key") || "";
  const contentType = url.searchParams.get("ct") || "";
  const exp = Number.parseInt(url.searchParams.get("exp") || "0", 10);
  const sig = url.searchParams.get("sig") || "";

  if (!verifyLocalPresignToken({ key, contentType, expires: exp, sig })) {
    return NextResponse.json(
      { ok: false, error: "Invalid or expired presigned token" },
      { status: 403 },
    );
  }

  const buf = Buffer.from(await request.arrayBuffer());
  if (buf.length === 0) {
    return NextResponse.json({ ok: false, error: "Empty upload body" }, { status: 400 });
  }
  await putR2Object(key, buf, contentType);
  return new NextResponse(null, { status: 200 });
}
