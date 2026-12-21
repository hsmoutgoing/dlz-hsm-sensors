import "server-only";
import sharp from "sharp";
import {
  getCloudflareImageZoneUrl,
  isCloudflareImageTransformEnabled,
} from "./cloudflare-edge";
import { getR2Object, putR2Object } from "./cloudflare-r2";
import type { CmsAsset, CmsImagePreset } from "./types";

export const CMS_IMAGE_PRESETS: Record<
  Exclude<CmsImagePreset, "original">,
  { width: number; height: number; label: string }
> = {
  "16x9-L": { width: 1600, height: 900, label: "16:9 横幅 / Hero / 新闻" },
  "3x4-L": { width: 900, height: 1200, label: "3:4 行业竖卡 / 业务部卡片" },
  "4x3-L": { width: 1200, height: 900, label: "4:3 产品画廊 / 案例图" },
  "1x1-L": { width: 960, height: 960, label: "1:1 方形缩略 / 高亮卡" },
  thumb: { width: 480, height: 320, label: "后台列表缩略图" },
};

export const VALID_IMAGE_PRESETS = new Set<string>([
  "original",
  ...Object.keys(CMS_IMAGE_PRESETS),
]);

export function clampFocal(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(1, Math.max(0, Math.round(value * 1000) / 1000));
}

/**
 * Pure crop-window solver: keeps the chosen focal point (focalX, focalY)
 * centered in the output aspect window without exceeding source boundaries.
 */
export function computeFocalCropRegion(
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number,
  focalX: number,
  focalY: number,
): { left: number; top: number; width: number; height: number } {
  const fx = clampFocal(focalX);
  const fy = clampFocal(focalY);
  const srcRatio = srcW / srcH;
  const targetRatio = targetW / targetH;

  let cropW = srcW;
  let cropH = srcH;
  if (srcRatio > targetRatio) {
    // Source is wider than target: crop horizontally around focalX
    cropW = Math.max(1, Math.round(srcH * targetRatio));
  } else if (srcRatio < targetRatio) {
    // Source is taller than target: crop vertically around focalY
    cropH = Math.max(1, Math.round(srcW / targetRatio));
  }

  const desiredLeft = Math.round(fx * srcW - cropW / 2);
  const desiredTop = Math.round(fy * srcH - cropH / 2);
  const left = Math.min(Math.max(0, desiredLeft), Math.max(0, srcW - cropW));
  const top = Math.min(Math.max(0, desiredTop), Math.max(0, srcH - cropH));

  return { left, top, width: cropW, height: cropH };
}

/**
 * Builds ABB-style Dynamic Media URLs for a CMS asset:
 * - When Cloudflare Image Transformations is enabled on a custom domain,
 *   routes directly through `/cdn-cgi/image/width=...,height=...,fit=cover,gravity=(x=...,y=...),format=auto/...`
 * - Otherwise routes through `/api/cms/media/[id]?preset=...&fx=...&fy=...`
 *   which performs sharp focal-point cropping and caches the WebP rendition in Cloudflare R2.
 */
export function buildAssetDeliveryUrls(asset: {
  id: string;
  kind: CmsAsset["kind"];
  focalX: number;
  focalY: number;
  publicUrl: string | null;
}): Record<CmsImagePreset, string> {
  const fx = clampFocal(asset.focalX);
  const fy = clampFocal(asset.focalY);
  const baseApi = `/api/cms/media/${asset.id}`;

  if (asset.kind !== "image") {
    const direct = asset.kind === "document" ? baseApi : asset.publicUrl || baseApi;
    return {
      original: direct,
      "16x9-L": direct,
      "3x4-L": direct,
      "4x3-L": direct,
      "1x1-L": direct,
      thumb: direct,
    };
  }

  const cfTransform = isCloudflareImageTransformEnabled();
  const zoneUrl = getCloudflareImageZoneUrl();

  const makeUrl = (preset: CmsImagePreset): string => {
    if (preset === "original") {
      return asset.publicUrl || `${baseApi}?preset=original`;
    }
    const dim = CMS_IMAGE_PRESETS[preset];
    if (cfTransform && zoneUrl && asset.publicUrl) {
      return `${zoneUrl}/cdn-cgi/image/width=${dim.width},height=${dim.height},fit=cover,gravity=(x=${fx},y=${fy}),format=auto/${asset.publicUrl}`;
    }
    return `${baseApi}?preset=${encodeURIComponent(preset)}&fx=${fx}&fy=${fy}`;
  };

  return {
    original: makeUrl("original"),
    "16x9-L": makeUrl("16x9-L"),
    "3x4-L": makeUrl("3x4-L"),
    "4x3-L": makeUrl("4x3-L"),
    "1x1-L": makeUrl("1x1-L"),
    thumb: makeUrl("thumb"),
  };
}

export async function inspectImageDimensions(
  buffer: Buffer,
): Promise<{ width: number; height: number } | null> {
  try {
    const meta = await sharp(buffer, { failOn: "none" }).metadata();
    if (meta.width && meta.height) {
      return { width: meta.width, height: meta.height };
    }
    return null;
  } catch {
    return null;
  }
}

export async function renderSmartCropWebp(
  sourceBuffer: Buffer,
  preset: Exclude<CmsImagePreset, "original">,
  focalX: number,
  focalY: number,
): Promise<Buffer> {
  const dim = CMS_IMAGE_PRESETS[preset];
  const rotated = sharp(sourceBuffer, { failOn: "none" }).rotate();
  const meta = await rotated.metadata();
  const srcW = meta.width || dim.width;
  const srcH = meta.height || dim.height;

  const region = computeFocalCropRegion(
    srcW,
    srcH,
    dim.width,
    dim.height,
    focalX,
    focalY,
  );

  return rotated
    .extract(region)
    .resize(dim.width, dim.height, { fit: "fill" })
    .webp({ quality: 84 })
    .toBuffer();
}

/**
 * Fetches or computes a focal-point smart-crop rendition, caching the WebP
 * result back inside Cloudflare R2 (or local R2 mirror) for instant repeat delivery.
 */
export async function getOrCreateRendition(options: {
  assetId: string;
  objectKey: string;
  preset: Exclude<CmsImagePreset, "original">;
  focalX: number;
  focalY: number;
}): Promise<Buffer | null> {
  const fx = clampFocal(options.focalX);
  const fy = clampFocal(options.focalY);
  const fxTag = Math.round(fx * 1000);
  const fyTag = Math.round(fy * 1000);
  const renditionKey = `cms/renditions/${options.assetId}/${options.preset}-x${fxTag}-y${fyTag}.webp`;

  const cached = await getR2Object(renditionKey);
  if (cached) {
    return cached.body;
  }

  const original = await getR2Object(options.objectKey);
  if (!original) {
    return null;
  }

  const rendered = await renderSmartCropWebp(
    original.body,
    options.preset,
    fx,
    fy,
  );

  // Cache asynchronously (best-effort) back into Cloudflare R2
  await putR2Object(renditionKey, rendered, "image/webp").catch(() => undefined);
  return rendered;
}
