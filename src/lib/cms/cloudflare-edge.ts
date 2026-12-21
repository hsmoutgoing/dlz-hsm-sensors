import "server-only";
import { site } from "@/lib/site";
import { getCloudflareDocumentConfig, getCloudflareR2Config, isLocalCmsMediaAllowed } from "./cloudflare-r2";
import type { CloudflareStackStatus } from "./types";

export function isCloudflareImageTransformEnabled(): boolean {
  const flag = process.env.CLOUDFLARE_IMAGE_TRANSFORMS_ENABLED?.trim().toLowerCase();
  const r2 = getCloudflareR2Config();
  return (flag === "true" || flag === "1") && Boolean(r2?.publicUrl);
}

export function getCloudflareImageZoneUrl(): string | null {
  const explicit = process.env.CLOUDFLARE_IMAGE_ZONE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  return getCloudflareR2Config()?.publicUrl ?? null;
}

export function isCloudflarePurgeConfigured(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_ZONE_ID?.trim() &&
      process.env.CLOUDFLARE_API_TOKEN?.trim() &&
      site.url.startsWith("https://"),
  );
}

export function isTurnstileConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() &&
      process.env.TURNSTILE_SECRET?.trim(),
  );
}

export function getTurnstileSiteKey(): string | null {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;
}

export function getCloudflareStackStatus(
  databaseMode: CloudflareStackStatus["databaseMode"],
  databaseReady: boolean,
): CloudflareStackStatus {
  const r2 = getCloudflareR2Config();
  const imageTransformEnabled = isCloudflareImageTransformEnabled();
  const cachePurgeConfigured = isCloudflarePurgeConfigured();
  const turnstileConfigured = isTurnstileConfigured();

  return {
    databaseMode,
    databaseReady,
    r2Configured: Boolean(r2),
    documentBucketConfigured: Boolean(getCloudflareDocumentConfig()),
    localMedia: !r2 && isLocalCmsMediaAllowed(),
    imageTransformEnabled,
    cachePurgeConfigured,
    turnstileConfigured,
  };
}

/**
 * Purges affected public URLs on Cloudflare Edge CDN after CMS publish/rollback.
 * Non-blocking and best-effort: failures are returned for audit logging without
 * rolling back the already-committed PostgreSQL publication.
 */
export async function purgeCloudflareZonePaths(paths: string[]): Promise<{
  attempted: boolean;
  ok: boolean;
  purgedCount: number;
  error?: string;
}> {
  const zoneId = process.env.CLOUDFLARE_ZONE_ID?.trim();
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!zoneId || !token || !isCloudflarePurgeConfigured() || paths.length === 0) {
    return { attempted: false, ok: true, purgedCount: 0 };
  }

  const uniqueUrls = Array.from(
    new Set(paths.map((path) => new URL(path, site.url)).filter((url) => url.origin === site.url).map((url) => url.href)),
  );
  if (!uniqueUrls.length) return { attempted: false, ok: true, purgedCount: 0 };

  // Cloudflare purge_cache accepts up to 30 URLs per API call.
  const chunks: string[][] = [];
  for (let i = 0; i < uniqueUrls.length; i += 30) {
    chunks.push(uniqueUrls.slice(i, i + 30));
  }

  let purgedCount = 0;
  try {
    for (const files of chunks) {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(zoneId)}/purge_cache`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ files }),
          signal: AbortSignal.timeout(8_000),
        },
      );
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        return {
          attempted: true,
          ok: false,
          purgedCount,
          error: `Cloudflare purge HTTP ${res.status}: ${body.slice(0, 160)}`,
        };
      }
      purgedCount += files.length;
    }
    return { attempted: true, ok: true, purgedCount };
  } catch (err) {
    return {
      attempted: true,
      ok: false,
      purgedCount,
      error: err instanceof Error ? err.message : "Cloudflare purge error",
    };
  }
}

/**
 * Canonical Cloudflare Turnstile server-side verification (fail-closed when enabled).
 */
export async function verifyTurnstileToken(input: {
  token: unknown;
  remoteIp?: string | null;
  expectedAction: string;
}): Promise<{ ok: true; skipped?: boolean } | { ok: false; error: string }> {
  const secret = process.env.TURNSTILE_SECRET?.trim();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  if (!secret && !siteKey) return { ok: true, skipped: true };
  if (!secret || !siteKey) {
    return { ok: false, error: "Security verification unavailable. Please contact us directly." };
  }

  const expectedHostnames = new Set(
    (process.env.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean),
  );

  if (
    typeof input.token !== "string" ||
    input.token.length === 0 ||
    input.token.length > 2048
  ) {
    return { ok: false, error: "Please complete the Cloudflare security check." };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: input.token,
    });
    if (input.remoteIp && input.remoteIp !== "unknown") {
      body.set("remoteip", input.remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) {
      return { ok: false, error: "Security verification failed. Please retry." };
    }

    const data = (await res.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };
    if (!data.success) {
      return { ok: false, error: "Security challenge expired or invalid." };
    }
    if (data.action && data.action !== input.expectedAction) {
      return { ok: false, error: "Security verification action mismatch." };
    }
    if (
      expectedHostnames.size > 0 &&
      (!data.hostname || !expectedHostnames.has(data.hostname))
    ) {
      return { ok: false, error: "Security verification hostname mismatch." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Security verification unavailable. Please retry." };
  }
}
