import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { dirname, normalize, resolve } from "node:path";

export interface CloudflareR2Config {
  accountId: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl: string | null;
}

export function getCloudflareR2Config(): CloudflareR2Config | null {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID?.trim();
  const bucket = process.env.CLOUDFLARE_R2_BUCKET?.trim();
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY?.trim();
  if (!accountId || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }
  const rawPublic = process.env.CLOUDFLARE_R2_PUBLIC_URL?.trim() || null;
  const publicUrl = rawPublic ? rawPublic.replace(/\/+$/, "") : null;
  return { accountId, bucket, accessKeyId, secretAccessKey, publicUrl };
}

export function isLocalCmsMediaAllowed(): boolean {
  return process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";
}

export function getCloudflareDocumentConfig(): CloudflareR2Config | null {
  const config = getCloudflareR2Config();
  const bucket = process.env.CLOUDFLARE_R2_DOCUMENT_BUCKET?.trim();
  if (!config || !bucket || bucket === config.bucket) return null;
  return { ...config, bucket, publicUrl: null };
}

function storageFor(key: string) {
  const document = key.startsWith("cms/originals/document/") || key.startsWith("cms/uploads/document/");
  const media = getCloudflareR2Config();
  const config = document ? getCloudflareDocumentConfig() : media;
  if (config || (!media && isLocalCmsMediaAllowed())) return config;
  throw new Error(document ? "请配置独立的私有 R2 文档存储桶" : "请配置 R2 媒体存储桶");
}

function localMirrorRoot(): string {
  return resolve(process.env.HSM_CMS_R2_LOCAL_DIR?.trim() || ".cms-r2-local");
}

function sanitizeKey(key: string): string {
  const cleaned = key.replace(/^\/+/, "").replace(/\.\.+/g, "");
  if (!cleaned || cleaned.includes("\0") || cleaned.includes("\\")) {
    throw new Error("Invalid R2 object key");
  }
  return cleaned;
}

function localPathForKey(key: string): string {
  const safe = sanitizeKey(key);
  const root = localMirrorRoot();
  const target = normalize(resolve(root, safe));
  if (!target.startsWith(`${root}/`) && target !== root) {
    throw new Error("Path traversal blocked");
  }
  return target;
}

/* ==========================================================================
   Pure Node.js AWS Signature Version 4 for Cloudflare R2 (region = "auto")
   ========================================================================== */
function sha256Hex(data: Buffer | Uint8Array | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function encodeRfc3986(str: string): string {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function encodeObjectPath(bucket: string, key: string): string {
  const segments = [bucket, ...sanitizeKey(key).split("/")].map(encodeRfc3986);
  return `/${segments.join("/")}`;
}

function amzDates(now = new Date()): { amzDate: string; dateStamp: string } {
  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return { amzDate: iso, dateStamp: iso.slice(0, 8) };
}

function signingKey(secretKey: string, dateStamp: string): Buffer {
  const kDate = hmacSha256(`AWS4${secretKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, "auto");
  const kService = hmacSha256(kRegion, "s3");
  return hmacSha256(kService, "aws4_request");
}

async function signedR2Fetch(
  config: CloudflareR2Config,
  method: "GET" | "PUT" | "HEAD" | "DELETE",
  key: string,
  options?: {
    body?: Buffer;
    contentType?: string;
    cacheControl?: string;
    range?: string;
  },
): Promise<Response> {
  const host = `${config.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = encodeObjectPath(config.bucket, key);
  const { amzDate, dateStamp } = amzDates();
  const payloadHash = options?.body ? sha256Hex(options.body) : sha256Hex("");

  const headersMap: Record<string, string> = {
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (options?.contentType) {
    headersMap["content-type"] = options.contentType;
  }
  if (options?.cacheControl) {
    headersMap["cache-control"] = options.cacheControl;
  }
  if (options?.range) {
    headersMap.range = options.range;
  }

  const sortedNames = Object.keys(headersMap).sort();
  const canonicalHeaders = sortedNames
    .map((name) => `${name}:${headersMap[name].trim()}\n`)
    .join("");
  const signedHeaders = sortedNames.join(";");

  const canonicalRequest = [
    method,
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signature = createHmac("sha256", signingKey(config.secretAccessKey, dateStamp))
    .update(stringToSign, "utf8")
    .digest("hex");

  const fetchHeaders = new Headers();
  for (const name of sortedNames) {
    if (name !== "host") fetchHeaders.set(name, headersMap[name]);
  }
  fetchHeaders.set(
    "Authorization",
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  );

  return fetch(`https://${host}${canonicalUri}`, {
    method,
    headers: fetchHeaders,
    body: options?.body ? new Uint8Array(options.body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
}

/* ==========================================================================
   Presigned PUT URL (Cloudflare R2 S3v4 OR signed Local R2 Mirror endpoint)
   ========================================================================== */
function localSigningSecret(): string {
  return (
    process.env.CMS_LOCAL_SIGNING_SECRET ||
    process.env.ADMIN_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "hsm-cms-local-r2-dev-mirror-secret"
  );
}

export function verifyLocalPresignToken(params: {
  key: string;
  contentType: string;
  expires: number;
  sig: string;
}): boolean {
  if (!Number.isFinite(params.expires) || Date.now() > params.expires) {
    return false;
  }
  const expected = createHmac("sha256", localSigningSecret())
    .update(`${sanitizeKey(params.key)}|${params.contentType}|${params.expires}`)
    .digest("base64url");
  const a = Buffer.from(params.sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface PresignedUploadTarget {
  uploadUrl: string;
  method: "PUT";
  headers: Record<string, string>;
  provider: "cloudflare-r2" | "local-r2";
  objectKey: string;
  publicUrl: string | null;
  expiresInSeconds: number;
}

export function createR2PresignedPutUrl(options: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}): PresignedUploadTarget {
  const safeKey = sanitizeKey(options.key);
  const expiresIn = Math.min(Math.max(options.expiresInSeconds ?? 900, 60), 3600);
  const config = storageFor(safeKey);

  if (!config) {
    const expires = Date.now() + expiresIn * 1000;
    const sig = createHmac("sha256", localSigningSecret())
      .update(`${safeKey}|${options.contentType}|${expires}`)
      .digest("base64url");
    const qs = new URLSearchParams({
      key: safeKey,
      ct: options.contentType,
      exp: String(expires),
      sig,
    });
    return {
      uploadUrl: `/admin/cms/api/assets/local-upload?${qs.toString()}`,
      method: "PUT",
      headers: { "Content-Type": options.contentType },
      provider: "local-r2",
      objectKey: safeKey,
      publicUrl: null,
      expiresInSeconds: expiresIn,
    };
  }

  const host = `${config.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = encodeObjectPath(config.bucket, safeKey);
  const { amzDate, dateStamp } = amzDates();
  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const credential = `${config.accessKeyId}/${scope}`;
  const signedHeaders = "content-type;host";

  const queryParams: [string, string][] = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", credential],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(expiresIn)],
    ["X-Amz-SignedHeaders", signedHeaders],
  ];
  queryParams.sort((a, b) => a[0].localeCompare(b[0]));

  const canonicalQuery = queryParams
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");

  const canonicalHeaders = `content-type:${options.contentType.trim()}\nhost:${host}\n`;
  const canonicalRequest = [
    "PUT",
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signature = createHmac("sha256", signingKey(config.secretAccessKey, dateStamp))
    .update(stringToSign, "utf8")
    .digest("hex");

  return {
    uploadUrl: `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`,
    method: "PUT",
    headers: { "Content-Type": options.contentType },
    provider: "cloudflare-r2",
    objectKey: safeKey,
    publicUrl: config.publicUrl ? `${config.publicUrl}/${safeKey}` : null,
    expiresInSeconds: expiresIn,
  };
}

/* ==========================================================================
   Object Read / Write / Delete (R2 Production + Local R2 Mirror)
   ========================================================================== */
export async function putR2Object(
  key: string,
  body: Buffer,
  contentType: string,
  cacheControl = "public, max-age=31536000, immutable",
): Promise<{ provider: "cloudflare-r2" | "local-r2"; publicUrl: string | null }> {
  const safeKey = sanitizeKey(key);
  const config = storageFor(safeKey);
  if (!config) {
    const target = localPathForKey(safeKey);
    await mkdir(dirname(target), { recursive: true, mode: 0o700 });
    await writeFile(target, body);
    await writeFile(
      `${target}.meta.json`,
      JSON.stringify({ contentType, bytes: body.length }),
      "utf8",
    );
    return { provider: "local-r2", publicUrl: null };
  }

  const res = await signedR2Fetch(config, "PUT", safeKey, {
    body,
    contentType,
    cacheControl: safeKey.startsWith("cms/originals/document/") ? "private, no-store" : cacheControl,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Cloudflare R2 PUT failed (${res.status}): ${errText.slice(0, 200)}`);
  }
  return {
    provider: "cloudflare-r2",
    publicUrl: config.publicUrl ? `${config.publicUrl}/${safeKey}` : null,
  };
}

export interface R2ObjectResult {
  body: Buffer;
  contentType: string;
  totalBytes: number;
  status: 200 | 206;
  contentRange?: string;
}

export async function getR2Object(
  key: string,
  rangeHeader?: string | null,
): Promise<R2ObjectResult | null> {
  const safeKey = sanitizeKey(key);
  const config = storageFor(safeKey);
  if (!config) {
    const target = localPathForKey(safeKey);
    try {
      const info = await stat(target);
      let contentType = "application/octet-stream";
      try {
        const meta = JSON.parse(await readFile(`${target}.meta.json`, "utf8")) as {
          contentType?: string;
        };
        if (meta.contentType) contentType = meta.contentType;
      } catch {
        // Fallback by extension below if meta file absent
      }
      const full = await readFile(target);
      if (rangeHeader && rangeHeader.startsWith("bytes=")) {
        const [rawStart, rawEnd] = rangeHeader.replace("bytes=", "").split("-");
        const start = rawStart ? Number.parseInt(rawStart, 10) : 0;
        const end = rawEnd
          ? Math.min(Number.parseInt(rawEnd, 10), info.size - 1)
          : info.size - 1;
        if (
          Number.isFinite(start) &&
          Number.isFinite(end) &&
          start >= 0 &&
          end >= start &&
          start < info.size
        ) {
          return {
            body: full.subarray(start, end + 1),
            contentType,
            totalBytes: info.size,
            status: 206,
            contentRange: `bytes ${start}-${end}/${info.size}`,
          };
        }
      }
      return {
        body: full,
        contentType,
        totalBytes: info.size,
        status: 200,
      };
    } catch {
      return null;
    }
  }

  const res = await signedR2Fetch(config, "GET", safeKey, {
    range: rangeHeader || undefined,
  });
  if (res.status === 404) return null;
  if (!res.ok && res.status !== 206) {
    throw new Error(`Cloudflare R2 GET failed (${res.status})`);
  }
  const arrayBuf = await res.arrayBuffer();
  const body = Buffer.from(arrayBuf);
  const contentType = res.headers.get("content-type") || "application/octet-stream";
  const contentRange = res.headers.get("content-range") || undefined;
  const totalBytes = Number.parseInt(
    res.headers.get("content-length") || String(body.length),
    10,
  );
  return {
    body,
    contentType,
    totalBytes: Number.isFinite(totalBytes) ? totalBytes : body.length,
    status: res.status === 206 ? 206 : 200,
    contentRange,
  };
}

export async function deleteR2Object(key: string): Promise<void> {
  const safeKey = sanitizeKey(key);
  const config = storageFor(safeKey);
  if (!config) {
    const target = localPathForKey(safeKey);
    await unlink(target).catch(() => undefined);
    await unlink(`${target}.meta.json`).catch(() => undefined);
    return;
  }
  await signedR2Fetch(config, "DELETE", safeKey).catch(() => undefined);
}
