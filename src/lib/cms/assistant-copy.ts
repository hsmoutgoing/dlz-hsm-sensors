import { z } from "zod";
import { applyLocaleOverlay, extractTranslatableEntries } from "./locales";
import { validateCmsPayload } from "./schemas";
import type { CmsDocType } from "./types";

const copyField = /(?:^|\.)(?:headline|subtitle|heroTitle|heroTagline|heroSubtitle|shortTitle|eyebrow|name|title|summary|description|body|introBody|introHeading|excerpt|heading|paragraphs)(?:\[\d+\])?$/;
export const assistantCopyTypes = new Set<CmsDocType>(["page_home", "page_campaign", "area", "industry", "product_line", "article"]);

export function assistantCopyFields(payload: Record<string, unknown>) {
  return extractTranslatableEntries(payload, 800).filter(item => copyField.test(item.path)).slice(0, 120);
}

export const copyEdit = z.object({ field: z.number().int().min(0).max(119), text: z.string().trim().min(1).max(4000) }).strict();
export const copyTarget = z.object({ key: z.string().regex(/^[a-z0-9_:-]{1,180}$/), head: z.string().uuid() }).strict();
export const copyProposal = copyTarget.extend({ edits: z.array(copyEdit).min(1).max(12) }).strict();
export type CopyProposal = z.infer<typeof copyProposal>;

export function prepareCopy(docType: CmsDocType, payload: Record<string, unknown>, edits: CopyProposal["edits"]) {
  if (!assistantCopyTypes.has(docType)) return null;
  const fields = assistantCopyFields(payload);
  const grouped: Record<string, string> = {};
  for (const edit of edits) {
    const field = fields[edit.field];
    if (!field || Object.hasOwn(grouped, field.path)) return null;
    grouped[field.path] = edit.text;
  }
  const next = applyLocaleOverlay(payload, grouped);
  const checked = validateCmsPayload(docType, next);
  if (!checked.ok) return null;
  return next;
}
