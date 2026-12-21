import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import {
  getCloudflareR2Config,
  isLocalCmsMediaAllowed,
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
  if (!isLocalCmsMediaAllowed() || getCloudflareR2Config()) {
    return NextResponse.json(
      { ok: false, error: "本地上传未启用" },
      { status: 404 },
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
