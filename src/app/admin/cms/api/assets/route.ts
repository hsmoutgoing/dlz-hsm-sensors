import { validPdf } from "@/lib/cms/documents";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import { putR2Object } from "@/lib/cms/cloudflare-r2";
import { inspectImageDimensions } from "@/lib/cms/media";
import {
  CmsStoreError,
  createCmsAssetRecord,
  listCmsAssets,
} from "@/lib/cms/store";
import type { CmsAssetKind } from "@/lib/cms/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES: Record<string, { kind: CmsAssetKind; ext: string; maxBytes: number }> = {
  "image/jpeg": { kind: "image", ext: "jpg", maxBytes: 12 * 1024 * 1024 },
  "image/png": { kind: "image", ext: "png", maxBytes: 12 * 1024 * 1024 },
  "image/webp": { kind: "image", ext: "webp", maxBytes: 12 * 1024 * 1024 },
  "image/avif": { kind: "image", ext: "avif", maxBytes: 12 * 1024 * 1024 },
  "video/mp4": { kind: "video", ext: "mp4", maxBytes: 50 * 1024 * 1024 },
  "video/webm": { kind: "video", ext: "webm", maxBytes: 50 * 1024 * 1024 },
  "application/pdf": { kind: "document", ext: "pdf", maxBytes: 25 * 1024 * 1024 },
};

export async function GET(request: Request) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    const url = new URL(request.url);
    const kind = url.searchParams.get("kind") as CmsAssetKind | null;
    const assets = await listCmsAssets(kind || undefined);
    return NextResponse.json({ ok: true, assets });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Failed to list assets";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}

export async function POST(request: Request) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "Missing file field" }, { status: 400 });
    }
    const spec = ALLOWED_TYPES[file.type];
    if (!spec) {
      return NextResponse.json(
        { ok: false, error: `不支持的文件类型：${file.type || "unknown"}` },
        { status: 400 },
      );
    }
    if (file.size <= 0 || file.size > spec.maxBytes) {
      return NextResponse.json(
        {
          ok: false,
          error: `文件体积超限（上限 ${Math.round(spec.maxBytes / 1024 / 1024)} MB；超大视频请走 Cloudflare R2 直传）`,
        },
        { status: 413 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (spec.kind === "document" && !validPdf(buffer)) {
      return NextResponse.json({ ok: false, error: "请上传完整的 PDF 文件" }, { status: 400 });
    }
    const id = randomUUID();
    const objectKey = `cms/originals/${spec.kind}/${id}.${spec.ext}`;
    const dims =
      spec.kind === "image" ? await inspectImageDimensions(buffer) : null;

    const stored = await putR2Object(objectKey, buffer, file.type);
    const rawFocalX = Number.parseFloat(String(form.get("focalX") ?? "0.5"));
    const rawFocalY = Number.parseFloat(String(form.get("focalY") ?? "0.5"));
    const altDefault = String(form.get("altDefault") ?? "").trim() || file.name;

    const asset = await createCmsAssetRecord({
      id,
      kind: spec.kind,
      filename: file.name || `${id}.${spec.ext}`,
      contentType: file.type,
      bytes: buffer.length,
      width: dims?.width ?? null,
      height: dims?.height ?? null,
      focalX: Number.isFinite(rawFocalX) ? rawFocalX : 0.5,
      focalY: Number.isFinite(rawFocalY) ? rawFocalY : 0.5,
      altDefault,
      storageProvider: stored.provider,
      objectKey,
      publicUrl: stored.publicUrl,
      visibility: spec.kind === "document" ? "private" : "public",
      actor,
    });

    return NextResponse.json({ ok: true, asset }, { status: 201 });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
