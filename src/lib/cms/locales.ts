import type { CmsOverlayLocale, CmsSiteLocale } from "./types";

const NON_TRANSLATABLE_KEYS = new Set([
  "id",
  "assetId",
  "contactSettings",
  "slug",
  "type",
  "href",
  "url",
  "src",
  "imageSrc",
  "videoSrc",
  "posterSrc",
  "heroImage",
  "heroPoster",
  "videoPoster",
  "logoSrc",
  "thumbSrc",
  "areaHref",
  "ctaHref",
  "portalHref",
  "dateIso",
  "date",
  "size",
  "format",
  "channel",
  "feedMode",
  "accent",
  "accentHover",
  "accentSoft",
  "gradientStart",
  "gradientEnd",
  "heroDarkBg",
  "imageAssetId",
  "linkedCatalogueSkus",
  "featuredProducts",
  "catalogueCategories",
  "hiddenBlocks",
  "valueProvider",
]);

const PROTECTED_IDENTIFIER_RE =
  /^(?:[\d\s.,+−–—/%°±×x:;()]+|(?:[A-Z]+[-/]?\d+[A-Z\d-]*|RS485|Modbus|HART|316L|SUS 316L|IP6\dK?|IE5|PDF|ZIP|AI|IoT|BESS|UPS|PUE|HVAC))$/i;

export function isValidOverlayLocale(value: unknown): value is CmsOverlayLocale {
  return (
    value === "zh" ||
    value === "de" ||
    value === "es" ||
    value === "fr" ||
    value === "ja"
  );
}

export function normalizeSiteLocale(value: unknown): CmsSiteLocale {
  if (isValidOverlayLocale(value)) return value;
  return "en";
}

export function isTranslatableField(key: string, value: string): boolean {
  if (NON_TRANSLATABLE_KEYS.has(key)) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("#")
  ) {
    return false;
  }
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return false;
  if (PROTECTED_IDENTIFIER_RE.test(trimmed)) return false;
  return true;
}

export interface TranslatableEntry {
  path: string;
  sourceText: string;
}

/**
 * Extracts all human-translatable string leaf paths from a Blueprint payload
 * (e.g. `hero.headline`, `industries.items[0].title`, `paragraphs[1]`).
 */
export function extractTranslatableEntries(
  payload: unknown,
  limit = 160,
): TranslatableEntry[] {
  const entries: TranslatableEntry[] = [];

  function walk(node: unknown, path: string, keyName: string) {
    if (entries.length >= limit) return;
    if (typeof node === "string") {
      if (isTranslatableField(keyName, node)) {
        entries.push({ path, sourceText: node });
      }
      return;
    }
    if (Array.isArray(node)) {
      if (NON_TRANSLATABLE_KEYS.has(keyName)) return;
      node.forEach((item, idx) => {
        walk(item, `${path}[${idx}]`, keyName);
      });
      return;
    }
    if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (NON_TRANSLATABLE_KEYS.has(k)) continue;
        walk(v, path ? `${path}.${k}` : k, k);
      }
    }
  }

  walk(payload, "", "");
  return entries;
}

function setByPath(target: unknown, path: string, value: string) {
  const tokens: (string | number)[] = [];
  const regex = /([^.[\]]+)|\[(\d+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(path)) !== null) {
    if (match[1] !== undefined) tokens.push(match[1]);
    else if (match[2] !== undefined) tokens.push(Number.parseInt(match[2], 10));
  }
  if (tokens.length === 0) return;

  let cursor: unknown = target;
  for (let i = 0; i < tokens.length - 1; i++) {
    const seg = tokens[i]!;
    if (cursor === null || typeof cursor !== "object") return;
    cursor = (cursor as Record<string | number, unknown>)[seg];
  }
  const last = tokens[tokens.length - 1]!;
  if (cursor !== null && typeof cursor === "object") {
    const container = cursor as Record<string | number, unknown>;
    if (typeof container[last] === "string") {
      container[last] = value;
    }
  }
}

/**
 * Merges a sparse MSM locale override map (`{ "hero.headline": "..." }`)
 * onto a Blueprint payload. Untranslated fields cleanly inherit the Blueprint.
 */
export function applyLocaleOverlay<T>(
  blueprint: T,
  overrides: Record<string, unknown> | null | undefined,
): T {
  if (!overrides || Object.keys(overrides).length === 0) {
    return blueprint;
  }
  const cloned = structuredClone(blueprint);
  for (const [path, val] of Object.entries(overrides)) {
    if (path === "contactSettings" || path.startsWith("contactSettings.") || path.endsWith(".assetId")) continue;
    if (typeof val === "string" && val.trim().length > 0) {
      setByPath(cloned, path, val);
    }
  }
  return cloned;
}
