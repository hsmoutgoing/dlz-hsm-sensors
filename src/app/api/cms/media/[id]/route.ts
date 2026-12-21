import { hasPublishedReference, servePdf } from "@/lib/cms/documents";
import { NextResponse } from "next/server";
import { getR2Object } from "@/lib/cms/cloudflare-r2";
import {
  VALID_IMAGE_PRESETS,
  clampFocal,
  getOrCreateRendition,
} from "@/lib/cms/media";
import { getCmsAsset } from "@/lib/cms/store";
import type { CmsImagePreset } from "@/lib/cms/types";

export const runtime = "nodejs";

/**
 * Public Dynamic Media delivery endpoint:
 * - Serves smart-cropped WebP renditions (`16x9-L`, `3x4-L`, `4x3-L`, `1x1-L`, `thumb`)
 *   anchored at the asset's focal point (fx, fy) and cached in Cloudflare R2.
 * - Streams original videos/PDFs with HTTP Range (206 Partial Content) support.
 * - Never serves `visibility = 'private'` assets.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const asset = await getCmsAsset(id);
  if (!asset || asset.visibility !== "public") {
    return new NextResponse("Not Found", { status: 404 });
  }

  if (asset.kind === "document") {
    if (!(await hasPublishedReference(id))) return new NextResponse(null, { status: 404 });
    return servePdf(asset, request);
  }

  const url = new URL(request.url);
  const rawPreset = url.searchParams.get("preset") || "original";
  const preset: CmsImagePreset = VALID_IMAGE_PRESETS.has(rawPreset)
    ? (rawPreset as CmsImagePreset)
    : "original";

  if (asset.kind === "image" && preset !== "original") {
    const rawFx = url.searchParams.get("fx");
    const rawFy = url.searchParams.get("fy");
    const focalX =
      rawFx !== null && Number.isFinite(Number(rawFx))
        ? clampFocal(Number(rawFx))
        : asset.focalX;
    const focalY =
      rawFy !== null && Number.isFinite(Number(rawFy))
        ? clampFocal(Number(rawFy))
        : asset.focalY;

    const webp = await getOrCreateRendition({
      assetId: asset.id,
      objectKey: asset.objectKey,
      preset,
      focalX,
      focalY,
    });
    if (!webp) {
      return new NextResponse("Object Missing", { status: 404 });
    }
    return new NextResponse(new Uint8Array(webp), {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(webp.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-CMS-Storage": asset.storageProvider,
        "X-CMS-Preset": preset,
      },
    });
  }

  const range = request.headers.get("range");
  const obj = await getR2Object(asset.objectKey, range);
  if (!obj) {
    return new NextResponse("Object Missing", { status: 404 });
  }

  const headers: Record<string, string> = {
    "Content-Type": asset.contentType || obj.contentType,
    "Content-Length": String(obj.body.length),
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-CMS-Storage": asset.storageProvider,
  };
  if (obj.contentRange) {
    headers["Content-Range"] = obj.contentRange;
  }
  return new NextResponse(new Uint8Array(obj.body), {
    status: obj.status,
    headers,
  });
}
