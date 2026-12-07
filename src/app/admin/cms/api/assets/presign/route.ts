import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import { createR2PresignedPutUrl, getR2Object } from "@/lib/cms/cloudflare-r2";
import { inspectImageDimensions } from "@/lib/cms/media";
import { CmsStoreError, createCmsAssetRecord } from "@/lib/cms/store";
import type { CmsAssetKind } from "@/lib/cms/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_DIRECT: Record<string, { kind: CmsAssetKind; ext: string; maxBytes: number }> = {
  "image/jpeg": { kind: "image", ext: "jpg", maxBytes: 25 * 1024 * 1024 },
  "image/png": { kind: "image", ext: "png", maxBytes: 25 * 1024 * 1024 },
  "image/webp": { kind: "image", ext: "webp", maxBytes: 25 * 1024 * 1024 },
  "image/avif": { kind: "image", ext: "avif", maxBytes: 25 * 1024 * 1024 },
  "video/mp4": { kind: "video", ext: "mp4", maxBytes: 120 * 1024 * 1024 },
  "video/webm": { kind: "video", ext: "webm", maxBytes: 120 * 1024 * 1024 },
  "application/pdf": { kind: "document", ext: "pdf", maxBytes: 50 * 1024 * 1024 },
};

/**
 * Step 1 of Cloudflare R2 Direct Browser Upload:
 * Issues an AWS SigV4 presigned PUT URL (or signed local R2 mirror URL)
 * so HD Hero MP4 videos up to 120MB bypass serverless body size caps.
 */
export async function POST(request: Request) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  let body: { filename?: string; contentType?: string; bytes?: number };
  try {
    body = (await request.json()) as {
      filename?: string;
      contentType?: string;
      bytes?: number;
    };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const contentType = String(body.contentType || "").trim();
  const spec = ALLOWED_DIRECT[contentType];
  if (!spec) {
    return NextResponse.json(
      { ok: false, error: `不支持的直传类型：${contentType || "unknown"}` },
      { status: 400 },
    );
  }
  const bytes = Number(body.bytes ?? 0);
  if (!Number.isFinite(bytes) || bytes <= 0 || bytes > spec.maxBytes) {
    return NextResponse.json(
      {
        ok: false,
        error: `文件体积超限（上限 ${Math.round(spec.maxBytes / 1024 / 1024)} MB）`,
      },
      { status: 413 },
    );
  }

  const id = randomUUID();
  const objectKey = `cms/originals/${spec.kind}/${id}.${spec.ext}`;
  const target = createR2PresignedPutUrl({
    key: objectKey,
    contentType,
    expiresInSeconds: 900,
  });

  return NextResponse.json({
    ok: true,
    assetId: id,
    kind: spec.kind,
    filename: String(body.filename || `${id}.${spec.ext}`).slice(0, 220),
    contentType,
    bytes,
    ...target,
  });
}

/**
 * Step 2 of Cloudflare R2 Direct Browser Upload:
 * Finalizes the uploaded object into cms_p0.assets (extracting image dimensions if image).
 */
export async function PUT(request: Request) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  let body: {
    assetId?: string;
    kind?: CmsAssetKind;
    filename?: string;
    contentType?: string;
    bytes?: number;
    objectKey?: string;
    provider?: "cloudflare-r2" | "local-r2";
    publicUrl?: string | null;
    altDefault?: string;
    focalX?: number;
    focalY?: number;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (
    !body.assetId ||
    !body.objectKey ||
    !body.contentType ||
    !body.kind ||
    !body.provider
  ) {
    return NextResponse.json(
      { ok: false, error: "Missing required finalize fields" },
      { status: 400 },
    );
  }

  try {
    let width: number | null = null;
    let height: number | null = null;
    if (body.kind === "image") {
      const obj = await getR2Object(body.objectKey);
      if (obj) {
        const dims = await inspectImageDimensions(obj.body);
        width = dims?.width ?? null;
        height = dims?.height ?? null;
      }
    }

    const asset = await createCmsAssetRecord({
      id: body.assetId,
      kind: body.kind,
      filename: body.filename || body.assetId,
      contentType: body.contentType,
      bytes: Number(body.bytes ?? 0),
      width,
      height,
      focalX: body.focalX ?? 0.5,
      focalY: body.focalY ?? 0.5,
      altDefault: body.altDefault || body.filename || "",
      storageProvider: body.provider,
      objectKey: body.objectKey,
      publicUrl: body.publicUrl ?? null,
      visibility: "public",
      actor,
    });

    return NextResponse.json({ ok: true, asset }, { status: 201 });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Failed to register asset";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
