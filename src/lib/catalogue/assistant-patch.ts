import { z } from 'zod/v4';
import { AI_MAX_MESSAGE } from './assistant-types';
import type { CatalogueContent } from './types';

const text = (max: number) => z.string().trim().min(1).max(max);
const index = z.number().int().min(0).max(19);
const operation = z.discriminatedUnion('op', [
  z.object({ op: z.literal('field'), field: z.enum(['name', 'summary', 'imageAlt']), text: text(450) }).strict(),
  z.object({ op: z.literal('row'), group: index, row: index, field: z.enum(['label', 'value']), text: text(500) }).strict(),
  z.object({ op: z.literal('group-title'), group: index, text: text(100) }).strict(),
  z.object({ op: z.literal('add-row'), group: index, label: text(120), value: text(500) }).strict(),
  z.object({ op: z.literal('add-group'), title: text(100), rows: z.array(z.object({ label: text(120), value: text(500) }).strict()).min(1).max(20) }).strict(),
]);

export const assistantResult = z.object({
  reply: text(AI_MAX_MESSAGE),
  operations: z.array(operation).max(30),
  mainImage: z.object({ file: z.number().int().min(0).max(3), alt: text(220) }).strict().nullable(),
  sources: z.array(z.object({ field: text(200), file: z.number().int().min(0).max(3),
    page: z.number().int().min(1).max(600).nullable(), excerpt: text(320) }).strict()).max(30),
}).strict();

export const assistantCreateResult = assistantResult.extend({
  identity: z.object({ model: z.string().trim().max(60).regex(/^[A-Za-z0-9]+(?:[ ._/-][A-Za-z0-9]+)*$/),
    category: z.enum(['flow', 'level', 'pressure', 'temperature', 'ultrasonic', 'gas', 'displacement', 'analytical', 'vibration', 'iot', 'motion']),
  }).strict().nullable(),
  missing: z.array(text(100)).max(10),
});

export function assistantContext(content: CatalogueContent) {
  let number = 0;
  return { name: content.name, summary: content.summary, imageAlt: content.imageAlt,
    specs: content.specs.map(({ title, rows }, group) => ({ group, title,
      rows: rows.map(({ label, value }, row) => ({ row, number: ++number, label, value })) })) };
}

// Handle explicit replacements of a single, unitless number without inference.
// Requests involving attachments, units, ranges or other edits still use the
// normal assistant flow, except that we clarify before dropping an existing unit.
const numericValue = /^[+\-−]?(?:\d+(?:\.\d+)?|\.\d+)$/;
const numberedValueEdit = /^(?:请\s*)?(?:把|将)\s*参数\s*([1-9]\d{0,2})\s*(?:的\s*)?(?:数值|值)\s*(?:修改|更改|改|设置)(?:成|为)\s*([+\-−]?(?:\d+(?:\.\d+)?|\.\d+))\s*[。！!]?$/;

export function numberedValueResult(content: CatalogueContent, request: string): z.infer<typeof assistantResult> | undefined {
  const match = numberedValueEdit.exec(request);
  if (!match || match[2].length > 500) return;
  const number = Number(match[1]);
  const text = match[2];
  const result = { sources: [], mainImage: null, operations: [] };
  const target = assistantContext(content).specs.flatMap(({ group, rows }) => rows.map(row => ({ group, ...row })))[number - 1];
  if (!target) return { ...result, reply: `当前草稿没有参数 ${number}。请核对编号后重试。` };
  const { label, value, group, row } = target;
  if (!numericValue.test(value) && value !== text) {
    return { ...result, reply: `「${label}」当前是「${value}」。请提供包含所需单位或范围的完整参数值。` };
  }
  if (value === text) return { ...result, reply: `「${label}」的数值已经是 ${text}。` };
  return { ...result, reply: `「${label}」：${value} → ${text}。`, operations: [{ op: 'row', group, row, field: 'value', text }] };
}

// Only this revision's saved fields are mutable. Existing IDs, images and any
// omitted fields remain untouched. Indexes resolve against the original snapshot.
export function applyAssistantOperations(content: CatalogueContent, operations: z.infer<typeof operation>[]) {
  const updated = structuredClone(content);
  const touched = new Set<string>();
  function claim(key: string) {
    if (touched.has(key)) throw new Error('Duplicate change');
    touched.add(key);
  }
  for (const op of operations) {
    if (op.op === 'field') {
      claim(op.field);
      updated[op.field] = op.text;
      continue;
    }
    if (op.op === 'add-group') {
      updated.specs.push({ title: op.title, rows: op.rows });
      continue;
    }
    const original = content.specs[op.group];
    const group = updated.specs[op.group];
    if (!original) throw new Error('Invalid group');
    if (op.op === 'group-title') {
      claim(`group:${op.group}`);
      group.title = op.text;
    } else if (op.op === 'add-row') {
      group.rows.push({ label: op.label, value: op.value });
    } else {
      if (!original.rows[op.row]) throw new Error('Invalid row');
      claim(`${op.group}:${op.row}:${op.field}`);
      group.rows[op.row][op.field] = op.text;
    }
  }
  return updated;
}
