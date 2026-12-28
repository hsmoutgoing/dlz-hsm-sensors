import { currentModel } from './range';
import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getCategory } from "../categories";
import type { CategorySlug } from "../content-types";
import { getProduct, products } from "../products";
import { getCatalogueDatabase, HWS10_SKU, type Query } from "./database";
import { catalogueEnglishSource, chineseCatalogueContent } from './localized-content';
import { withoutCatalogueSpecIds } from './spec-identities';
import {
  CATALOGUE_MAX_IMAGE_BYTES,
  type CatalogueActor,
  type CatalogueContent,
  type CatalogueEntry,
  type CatalogueEvent,
  type CatalogueSource,
  type CatalogueRevision,
  type CatalogueRevisionContent,
  type CatalogueState,
} from "./types";

export { isCatalogueEnabled } from "./database";
export { CATALOGUE_MAX_IMAGE_BYTES } from "./types";

const statuses = { disabled: 503, forbidden: 403, invalid: 400, conflict: 409, not_found: 404 };

export class CatalogueError extends Error {
  readonly status: number;

  constructor(readonly code: keyof typeof statuses, message: string) {
    super(message);
    this.name = "CatalogueError";
    this.status = statuses[code];
  }
}

const imagePrefix = "/catalogue-image/";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id = z.string().regex(uuid, "Invalid catalogue identifier.");
const text = (max: number, min = 1) => z.string().trim().min(min).max(max)
  // PostgreSQL JSONB cannot represent NUL or unpaired surrogates.
  .refine((value) => !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]/u.test(value), "Invalid character.");
const actorSchema = z.object({ id: text(200), label: text(200), role: z.enum(["editor", "publisher"]) });
const distinct = (values: string[]) => new Set(values.map((value) => value.toLowerCase())).size === values.length;
const specId = z.union([id, z.string().regex(/^legacy-[0-9a-f]{64}$/)]).optional();
const distinctIds = (entries: {id?: string}[]) => distinct(entries.flatMap(({ id }) => id ? [id] : []));
const groupSchema = z.object({
  id: specId,
  title: text(100),
  rows: z.array(z.object({ id: specId, label: text(120), value: text(500) }).strict()).min(1).max(20)
    .refine((rows) => distinct(rows.map((row) => row.label)) && distinctIds(rows), "Specification labels and IDs must be unique within a group."),
}).strict();
const contentSchema = z.object({
  name: text(120, 0),
  summary: text(450, 0),
  specs: z.array(groupSchema).max(10)
    .refine((groups) => distinct(groups.map((group) => group.title)) && distinctIds(groups), "Specification group titles and IDs must be unique."),
  image: z.string().max(240),
  imageAlt: text(220, 0),
}).strict().refine((content) => JSON.stringify({ ...content, specs: withoutCatalogueSpecIds(content.specs) }).length <= 32_000, "Catalogue content is too long.");
const skuSchema = z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const createSchema = z.object({
  model: z.string().trim().max(60).regex(/^[A-Za-z0-9]+(?:[ ._/-][A-Za-z0-9]+)*$/),
  category: z.string().transform((value, ctx) => {
    const category = getCategory(value);
    if (category) return category.slug;
    ctx.addIssue({ code: 'custom', message: 'Invalid category.' });
    return z.NEVER;
  }),
  content: contentSchema,
}).strict();
const fields = { sku: skuSchema.optional(), expectedHead: id };
const commandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), ...fields, content: contentSchema, english: contentSchema.optional() }).strict(),
  z.object({ action: z.literal("submit"), ...fields }).strict(),
  z.object({ action: z.literal("discard-draft"), ...fields, expectedDraft: id }).strict(),
  z.object({ action: z.literal("publish"), ...fields, expectedSubmission: id }).strict(),
  z.object({ action: z.literal("reject"), ...fields, expectedSubmission: id, reason: text(500) }).strict(),
  z.object({ action: z.literal("rollback"), ...fields, revisionId: id }).strict(),
  z.object({ action: z.literal("list"), ...fields }).strict(),
  z.object({ action: z.literal("unlist"), ...fields }).strict(),
  z.object({ action: z.literal("archive"), ...fields }).strict(),
  z.object({ action: z.literal("restore"), ...fields }).strict(),
]);

function imageId(image: string): string | null {
  if (!image.startsWith(imagePrefix)) return null;
  const candidate = image.slice(imagePrefix.length);
  return uuid.test(candidate) ? candidate : null;
}

function checkedActor(raw: CatalogueActor): CatalogueActor {
  const result = actorSchema.safeParse(raw);
  if (!result.success) throw new CatalogueError("forbidden", "A valid catalogue account is required.");
  return result.data;
}

type ProductRow = {
  sku: string; model: string; category: CategorySlug;
  listed: boolean; archived: boolean;
  head: string;
  published_id: string | null;
  draft_id: string | null;
  submitted_id: string | null;
  editable: boolean;
};

type RevisionRow = Omit<CatalogueRevision, "createdAt"> & { created_at: string | Date };
type EventRow = Omit<CatalogueEvent, "createdAt" | "revisionId"> & {
  created_at: string | Date;
  revision_id: string | null;
  asset_id: string | null;
};

function revision({ created_at, ...row }: RevisionRow): CatalogueRevision {
  return { ...row, createdAt: new Date(created_at).toISOString() };
}

async function databaseOrThrow() {
  const database = await getCatalogueDatabase();
  if (!database) throw new CatalogueError("disabled", "Catalogue editing is not configured.");
  return database;
}

function catalogueIdentity(row: Pick<ProductRow, 'sku' | 'category' | 'model'>) {
  const category = row.sku === 'hsmwz-121' && row.category === 'iot' ? 'vibration' : row.category;
  return { category, model: currentModel(row.model) };
}

async function product(query: Query, sku: string, lock: "share" | "update"): Promise<ProductRow> {
  if (!skuSchema.safeParse(sku).success) throw new CatalogueError('not_found', '找不到所选产品。');
  const [row] = await query<ProductRow>(
    `SELECT sku, model, category, listed, archived, head, published_id, draft_id, submitted_id, editable
       FROM catalogue_p0.products WHERE sku = $1 AND category IS NOT NULL ${lock === "update" ? "FOR UPDATE" : "FOR SHARE"}`,
    [sku],
  );
  if (!row) throw new CatalogueError('not_found', '找不到所选产品。');
  return row;
}

async function snapshot(query: Query, row: ProductRow): Promise<CatalogueState> {
  const pointers = await query<RevisionRow>(
    `SELECT id, content, actor, created_at FROM catalogue_p0.revisions
       WHERE sku = $1 AND id IN ($2, $3, $4)`,
    [row.sku, row.published_id, row.draft_id, row.submitted_id],
  );
  const history = await query<RevisionRow>(
    `SELECT r.id, r.content, r.actor, r.created_at FROM catalogue_p0.revisions r
       JOIN (
         SELECT revision_id, max(id) AS last_publication FROM catalogue_p0.events
         WHERE sku = $1 AND action IN ('seed','publish','rollback') GROUP BY revision_id
       ) h ON h.revision_id = r.id WHERE r.sku = $1 ORDER BY h.last_publication DESC`,
    [row.sku],
  );
  const events = await query<EventRow>(
    `SELECT id::text, action, revision_id, asset_id, actor, reason, created_at FROM catalogue_p0.events
       WHERE sku = $1 ORDER BY catalogue_p0.events.id DESC`,
    [row.sku],
  );
  const sources = await query<CatalogueSource>(`SELECT id, name, content_type AS "contentType",
    octet_length(bytes) AS bytes, revision_id AS "revisionId" FROM catalogue_p0.sources
    WHERE sku = $1 ORDER BY name, id`, [row.sku]);
  const byId = new Map(pointers.map((entry) => [entry.id, revision(entry)]));
  return {
    sku: row.sku, ...catalogueIdentity(row), listed: row.listed, archived: row.archived,
    imported: Boolean(getProduct(row.sku)), head: row.head, sources,
    ...(row.published_id ? { published: byId.get(row.published_id) } : {}),
    ...(row.draft_id ? { draft: byId.get(row.draft_id) } : {}),
    ...(row.submitted_id ? { submitted: byId.get(row.submitted_id) } : {}),
    history: history.map(revision),
    events: events.map(({ revision_id, asset_id, created_at, ...event }) => ({
      ...event, revisionId: revision_id, assetId: asset_id, createdAt: new Date(created_at).toISOString(),
    })),
  };
}

/** For authenticated editorial routes only; contains unpublished data. */
export async function readCatalogue(sku = HWS10_SKU): Promise<CatalogueState> {
  const database = await databaseOrThrow();
  return database.transaction(async (query) => snapshot(query, await product(query, sku, 'share')));
}

export async function readCataloguePreview(revisionId: string) {
  if (!uuid.test(revisionId)) return null;
  const database = await databaseOrThrow();
  return database.transaction(async query => {
    const [match] = await query<{ sku: string }>('SELECT sku FROM catalogue_p0.revisions WHERE id = $1', [revisionId]);
    if (!match) return null;
    return snapshot(query, await product(query, match.sku, 'share'));
  });
}

export async function readCatalogueEntries(): Promise<CatalogueEntry[]> {
  const database = await databaseOrThrow();
  const entries = await database.query<CatalogueEntry>(`SELECT p.sku, p.model, p.category, coalesce(nullif(r.content->>'name', ''), p.model) AS name,
    CASE WHEN p.archived THEN 'archived' WHEN p.listed THEN 'listed' WHEN p.published_id IS NULL THEN 'unpublished' ELSE 'unlisted' END AS visibility,
    CASE WHEN p.submitted_id IS NOT NULL THEN 'review' WHEN p.draft_id IS NOT NULL THEN 'draft' ELSE 'approved' END AS workflow
    FROM catalogue_p0.products p LEFT JOIN catalogue_p0.revisions r ON r.sku = p.sku AND r.id = coalesce(p.submitted_id, p.draft_id, p.published_id)
    WHERE p.category IS NOT NULL ORDER BY p.model, p.sku`);
  return entries.map(entry => ({ ...entry, ...catalogueIdentity(entry) }));
}

/** null means the CMS is intentionally disabled; database failures propagate. */
export async function readPublicCatalogue(): Promise<{ sku: string; model: string; category: CategorySlug; content: CatalogueRevisionContent; modifiedAt: string }[] | null> {
  const database = await getCatalogueDatabase();
  if (!database) return null;
  const rows = await database.query<{ sku: string; model: string; category: CategorySlug; content: CatalogueRevisionContent; created_at: string | Date }>(
    `SELECT p.sku, p.model, p.category, r.content, r.created_at FROM catalogue_p0.products p
       JOIN catalogue_p0.revisions r ON r.sku = p.sku AND r.id = p.published_id
       WHERE p.listed AND NOT p.archived AND p.category IS NOT NULL ORDER BY p.model, p.sku`);
  return rows.map(({ created_at, ...row }) => ({ ...row, ...catalogueIdentity(row), modifiedAt: new Date(created_at).toISOString() }));
}

export async function readPublishedHws10(): Promise<CatalogueRevisionContent | null> {
  return (await readPublicCatalogue())?.find(row => row.sku === HWS10_SKU)?.content ?? null;
}

async function audit(
  query: Query,
  sku: string,
  action: CatalogueEvent["action"],
  actor: CatalogueActor,
  revisionId: string | null,
  reason: string | null = null,
  assetId: string | null = null,
  source?: 'assistant',
): Promise<void> {
  await query(
    `INSERT INTO catalogue_p0.events (sku, action, revision_id, actor, reason, asset_id)
       VALUES ($1, $2, $3, $4::text::jsonb, $5, $6)`,
    [sku, action, revisionId, JSON.stringify({ ...actor, ...(source && { source }) }), reason, assetId],
  );
}

type Raster = { bytes: Uint8Array; contentType: string };
type AssistantSave = {
  source: 'assistant'; connectionVersion: string; attachment?: Raster;
  files?: (Raster & { name: string })[];
};

async function checkConnection(query: Query, options?: AssistantSave) {
  if (!options) return;
  const [connection] = await query<{ version: string }>(
    'SELECT version FROM catalogue_p0.assistant_connection WHERE singleton FOR SHARE',
  );
  if (connection?.version !== options.connectionVersion) {
    throw new CatalogueError('conflict', 'AI 设置已变化，未保存改动。请重新打开助手。');
  }
}

function checkDetails(content: CatalogueContent, english?: CatalogueContent) {
  if (!content.name || !content.summary || !content.specs.length || !content.image || !content.imageAlt) {
    throw new CatalogueError('invalid', '请补齐中文名称、简介、技术参数、主图及替代文字。');
  }
  if (english && (!english.name || !english.summary || !english.specs.length || !english.imageAlt)) {
    throw new CatalogueError('invalid', '请补齐英文名称、简介、技术参数及主图替代文字。');
  }
}

async function writeDraft(query: Query, sku: string, actor: CatalogueActor, candidate: CatalogueContent,
  english?: CatalogueContent, picture?: Buffer, options?: AssistantSave) {
  const assetId = picture ? randomUUID() : imageId(candidate.image);
  if (picture) {
    await query(`INSERT INTO catalogue_p0.assets (sku, id, content_type, bytes) VALUES ($1, $2, $3, decode($4, 'base64'))`,
      [sku, assetId, storedPictureType, picture.toString('base64')]);
    await audit(query, sku, 'upload', actor, null, null, assetId, options?.source);
  } else if (assetId) {
    const [asset] = await query<{ id: string }>('SELECT id FROM catalogue_p0.assets WHERE sku = $1 AND id = $2', [sku, assetId]);
    if (!asset) throw new CatalogueError('invalid', '主图不属于此产品。');
  } else if (candidate.image && candidate.image !== getProduct(sku)?.image) {
    throw new CatalogueError('invalid', '请选择原目录主图，或为此产品上传新图。');
  }
  const localized = chineseCatalogueContent(candidate);
  const image = picture ? imagePrefix + assetId : candidate.image;
  const content: CatalogueRevisionContent = {
    ...localized, image,
    specs: localized.specs.map(group => ({
      ...group, id: group.id ?? randomUUID(), rows: group.rows.map(spec => ({ ...spec, id: spec.id ?? randomUUID() })),
    })),
    ...(english && { english: { ...english, image: english.image || image } }),
  };
  const revisionId = randomUUID();
  await query('INSERT INTO catalogue_p0.revisions (sku, id, content, asset_id, actor) VALUES ($1, $2, $3::text::jsonb, $4, $5::text::jsonb)',
    [sku, revisionId, JSON.stringify(content), assetId, JSON.stringify(actor)]);
  for (const file of options?.files ?? []) {
    await query(`INSERT INTO catalogue_p0.sources (sku, id, revision_id, name, content_type, bytes)
      VALUES ($1, $2, $3, $4, $5, decode($6, 'base64'))`,
    [sku, randomUUID(), revisionId, file.name, file.contentType, Buffer.from(file.bytes).toString('base64')]);
  }
  return revisionId;
}

function parseOrThrow<T>(result: z.SafeParseReturnType<unknown, T>): T {
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new CatalogueError('invalid', `${issue.path.join('.') || 'Command'}: ${issue.message}`);
}

export async function createCatalogueProduct(actor: CatalogueActor, input: unknown, options?: AssistantSave): Promise<CatalogueState> {
  actor = checkedActor(actor);
  const { model: supplied, category, content } = parseOrThrow(createSchema.safeParse(input));
  const model = currentModel(supplied);
  const sku = model.toLowerCase().replace(/[ ._/-]+/g, '-');
  // Keep imported canonical slugs reserved, including when a seed is archived.
  if (getProduct(sku) || products.some(item => item.model.toLowerCase() === model.toLowerCase())) throw new CatalogueError('conflict', '此产品网址已存在，请在产品库打开现有产品。');
  const picture = options?.attachment && await encodeCatalogueRaster(options.attachment);
  const database = await databaseOrThrow();
  return database.transaction(async query => {
    await checkConnection(query, options);
    const created = await query<{ sku: string }>(`INSERT INTO catalogue_p0.products (sku, model, category, editable, head)
      VALUES ($1, $2, $3, true, $4) ON CONFLICT DO NOTHING RETURNING sku`, [sku, model, category, randomUUID()]);
    if (!created.length) throw new CatalogueError('conflict', '该型号或网址已存在（包括回收站），未覆盖现有产品。');
    const draftId = await writeDraft(query, sku, actor, content, undefined, picture, options);
    await query('UPDATE catalogue_p0.products SET draft_id = $2 WHERE sku = $1', [sku, draftId]);
    await audit(query, sku, 'create', actor, draftId, null, null, options?.source);
    return snapshot(query, await product(query, sku, 'update'));
  });
}

export async function catalogueCommand(actor: CatalogueActor, input: unknown, options?: AssistantSave): Promise<CatalogueState> {
  actor = checkedActor(actor);
  const command = parseOrThrow(commandSchema.safeParse(input));
  const sku = command.sku ?? HWS10_SKU;
  if (options && (command.action !== 'save' || command.english)) throw new CatalogueError('forbidden', 'Assistant operations are draft-only.');
  const picture = options?.attachment && await encodeCatalogueRaster(options.attachment);
  const editorAction = command.action === 'save' || command.action === 'submit' || command.action === 'discard-draft';
  if (!editorAction && actor.role !== 'publisher') {
    throw new CatalogueError('forbidden', '此账号不能执行此操作。');
  }
  const database = await databaseOrThrow();

  return database.transaction(async query => {
    const row = await product(query, sku, 'update');
    if (row.head !== command.expectedHead) throw new CatalogueError('conflict', '版本已变化，请刷新后重试。');
    if (row.archived && command.action !== 'restore') throw new CatalogueError('forbidden', '请先从回收站恢复此产品。');
    await checkConnection(query, options);

    let revisionId: string | null = null;
    let reason: string | null = null;
    const conflict = (message: string) => new CatalogueError('conflict', message);
    async function readContent(id: string | null) {
      const [version] = await query<{ content: CatalogueRevisionContent }>(
        'SELECT content FROM catalogue_p0.revisions WHERE sku = $1 AND id = $2', [sku, id]);
      return version?.content;
    }
    switch (command.action) {
      case 'save': {
        if (row.submitted_id) throw conflict('请先处理待审版本。');
        const bundled = getProduct(sku);
        if (bundled) checkDetails({ ...command.content, image: picture ? 'uploaded' : command.content.image });
        if (bundled && command.english) checkDetails(command.content, command.english);
        const existing = await readContent(row.draft_id ?? row.published_id);
        const english = command.english ?? (bundled && existing ? catalogueEnglishSource(existing) : existing?.english);
        if (command.english) {
          // The main image is always shared. Never consume a separate path from an editor.
          command.english.image = picture ? '' : command.content.image;
        }
        revisionId = await writeDraft(query, sku, actor, command.content, english, picture, options);
        row.draft_id = revisionId;
        break;
      }
      case 'discard-draft': {
        if (row.submitted_id || row.draft_id !== command.expectedDraft) throw conflict('此版本不再是当前可编辑草稿。');
        revisionId = row.draft_id;
        // With no approved version, keep the draft attached for recovery and reserve the SKU.
        if (!row.published_id) {
          row.archived = true;
        } else {
          row.draft_id = null;
        }
        break;
      }
      case 'submit': {
        if (!row.draft_id) throw conflict('请先保存草稿。');
        const draft = await readContent(row.draft_id);
        if (!draft) throw new Error('Draft revision missing');
        if (!getProduct(sku)) {
          if (!draft.english) throw new CatalogueError('invalid', '请先填写已核对的英文内容。');
          checkDetails(draft, draft.english);
        }
        revisionId = row.draft_id;
        row.draft_id = null;
        row.submitted_id = revisionId;
        break;
      }
      case 'publish':
      case 'reject':
        if (!row.submitted_id || row.submitted_id !== command.expectedSubmission) throw conflict('此版本并非当前待审版本。');
        revisionId = row.submitted_id;
        row.submitted_id = null;
        if (command.action === 'publish') row.published_id = revisionId;
        else { row.draft_id = revisionId; reason = command.reason; }
        break;
      case 'rollback': {
        if (row.submitted_id) throw conflict('请处理待审版本后再回滚。');
        const [historical] = await query<{ revision_id: string }>(`SELECT revision_id FROM catalogue_p0.events WHERE sku = $1 AND revision_id = $2
          AND action IN ('seed','publish','rollback') LIMIT 1`, [sku, command.revisionId]);
        if (!historical) throw new CatalogueError('not_found', '只能恢复此产品的已批准版本。');
        if (row.published_id === command.revisionId) throw conflict('此版本已是当前批准版本。');
        revisionId = row.published_id = command.revisionId;
        break;
      }
      case 'list':
        if (!row.published_id || row.listed) throw conflict('请先批准可上架的版本。');
        row.listed = true;
        break;
      case 'unlist':
        if (!row.listed) throw conflict('产品已经下架。');
        row.listed = false;
        break;
      case 'archive':
        if (row.submitted_id) throw conflict('请先处理待审版本，再移至回收站。');
        row.listed = false;
        row.archived = true;
        break;
      case 'restore':
        if (!row.archived) throw conflict('此产品不在回收站。');
        row.archived = false;
        break;
    }

    row.head = randomUUID();
    const updated = await query<{ head: string }>(
      `UPDATE catalogue_p0.products SET head = $2, published_id = $3, draft_id = $4, submitted_id = $5, listed = $7, archived = $8
       WHERE sku = $1 AND head = $6 RETURNING head`,
      [sku, row.head, row.published_id, row.draft_id, row.submitted_id, command.expectedHead, row.listed, row.archived],
    );
    if (!updated.length) throw conflict('版本已变化，请刷新后重试。');
    await audit(query, sku, command.action, actor, revisionId, reason, null, options?.source);
    return snapshot(query, row);
  });
}

const acceptedPictures = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" } as const;
const storedPictureType = "image/webp";
const maxImageSide = 4096;
const maxImagePixels = 10_000_000;

function matchesRasterHeader(bytes: Buffer, format: keyof typeof acceptedPictures): boolean {
  switch (format) {
    case "image/jpeg":
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "image/png":
      return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case "image/webp":
      return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  }
}

async function encodeCatalogueRaster(input: { bytes: Uint8Array; contentType: string }): Promise<Buffer> {
  if (typeof input?.contentType !== "string" || !Object.hasOwn(acceptedPictures, input.contentType) ||
      !(input.bytes instanceof Uint8Array) || input.bytes.byteLength < 1 || input.bytes.byteLength > CATALOGUE_MAX_IMAGE_BYTES) {
    throw new CatalogueError("invalid", "Upload a JPEG, PNG or WebP image no larger than 2 MiB.");
  }
  const source = Buffer.from(input.bytes);
  const contentType = input.contentType as keyof typeof acceptedPictures;
  if (!matchesRasterHeader(source, contentType)) {
    throw new CatalogueError("invalid", "The image does not match its declared raster format.");
  }
  const { default: sharp } = await import("sharp");
  let encoded: Buffer;
  try {
    const raster = sharp(source, { failOn: "warning", limitInputPixels: maxImagePixels });
    const info = await raster.metadata();
    if (info.format !== acceptedPictures[contentType] || (info.pages ?? 1) > 1 || !info.width || !info.height ||
        info.width > maxImageSide || info.height > maxImageSide) {
      throw new Error("Invalid raster format or dimensions.");
    }
    // Decode all pixels and encode a fresh raster; do not store source metadata or trailing data.
    encoded = await raster.rotate().webp({ quality: 85 }).toBuffer();
  } catch {
    throw new CatalogueError("invalid", "The image could not be decoded as a supported still raster within the size limits.");
  }
  if (!encoded.length || encoded.length > CATALOGUE_MAX_IMAGE_BYTES) {
    throw new CatalogueError("invalid", "The processed image is too large.");
  }
  return encoded;
}

export async function uploadCatalogueAsset(
  actor: CatalogueActor,
  input: { bytes: Uint8Array; contentType: string },
  sku = HWS10_SKU,
): Promise<{ id: string; image: string; contentType: string }> {
  actor = checkedActor(actor);
  const database = await databaseOrThrow();
  const encoded = await encodeCatalogueRaster(input);
  const assetId = randomUUID();
  await database.transaction(async (query) => {
    const row = await product(query, sku, "update");
    if (row.archived || row.submitted_id) throw new CatalogueError("forbidden", "此产品当前不可编辑。");
    await query(
      `INSERT INTO catalogue_p0.assets (sku, id, content_type, bytes) VALUES ($1, $2, $3, decode($4, 'base64'))`,
      [sku, assetId, storedPictureType, encoded.toString("base64")],
    );
    await audit(query, sku, "upload", actor, null, null, assetId);
  });
  return { id: assetId, image: imagePrefix + assetId, contentType: storedPictureType };
}

/** Set allowPrivate only after authenticating an editorial session. */
export async function readAsset(assetId: string, allowPrivate = false): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  if (typeof assetId !== "string" || !uuid.test(assetId)) return null;
  const database = await getCatalogueDatabase();
  if (!database) return null;
  const [asset] = await database.query<{ bytes: Uint8Array; content_type: string }>(
    `SELECT a.bytes, a.content_type FROM catalogue_p0.assets a WHERE a.id = $1 AND (
       $2::boolean OR EXISTS (
         SELECT 1 FROM catalogue_p0.products p JOIN catalogue_p0.revisions r
           ON r.sku = p.sku AND r.id = p.published_id WHERE p.listed AND NOT p.archived AND r.sku = a.sku AND r.asset_id = a.id
       )
     )`,
    [assetId, allowPrivate === true],
  );
  return asset ? { bytes: asset.bytes, contentType: asset.content_type } : null;
}

/** Internal downloads only: authenticate before calling. */
export async function readCatalogueSource(id: string) {
  if (!uuid.test(id)) return null;
  const database = await databaseOrThrow();
  const [file] = await database.query<{ bytes: Uint8Array; name: string }>(
    'SELECT bytes, name FROM catalogue_p0.sources WHERE id = $1', [id]);
  return file ?? null;
}
