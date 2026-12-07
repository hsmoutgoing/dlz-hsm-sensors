export interface CmsFieldDiff {
  path: string;
  change: "added" | "removed" | "modified";
  before: string;
  after: string;
}

function summarize(value: unknown): string {
  if (value === undefined) return "—";
  if (value === null) return "null";
  if (typeof value === "string") {
    return value.length > 180 ? `${value.slice(0, 177)}...` : value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  const json = JSON.stringify(value);
  return json.length > 180 ? `${json.slice(0, 177)}...` : json;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Produces a concise human-readable field diff between two immutable CMS
 * revision payloads for review & publish approval dialogs.
 */
export function diffCmsPayloads(
  before: unknown,
  after: unknown,
  prefix = "",
  limit = 120,
): CmsFieldDiff[] {
  const out: CmsFieldDiff[] = [];

  function walk(a: unknown, b: unknown, path: string) {
    if (out.length >= limit) return;
    if (Object.is(a, b)) return;

    if (Array.isArray(a) && Array.isArray(b)) {
      const maxLen = Math.max(a.length, b.length);
      for (let i = 0; i < maxLen; i++) {
        const nextPath = path ? `${path}[${i}]` : `[${i}]`;
        if (i >= a.length) {
          out.push({
            path: nextPath,
            change: "added",
            before: "—",
            after: summarize(b[i]),
          });
        } else if (i >= b.length) {
          out.push({
            path: nextPath,
            change: "removed",
            before: summarize(a[i]),
            after: "—",
          });
        } else {
          walk(a[i], b[i], nextPath);
        }
      }
      return;
    }

    if (isPlainObject(a) && isPlainObject(b)) {
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      for (const key of keys) {
        const nextPath = path ? `${path}.${key}` : key;
        if (!(key in a)) {
          out.push({
            path: nextPath,
            change: "added",
            before: "—",
            after: summarize(b[key]),
          });
        } else if (!(key in b)) {
          out.push({
            path: nextPath,
            change: "removed",
            before: summarize(a[key]),
            after: "—",
          });
        } else {
          walk(a[key], b[key], nextPath);
        }
      }
      return;
    }

    out.push({
      path: path || "(root)",
      change: a === undefined ? "added" : b === undefined ? "removed" : "modified",
      before: summarize(a),
      after: summarize(b),
    });
  }

  walk(before, after, prefix);
  return out;
}
