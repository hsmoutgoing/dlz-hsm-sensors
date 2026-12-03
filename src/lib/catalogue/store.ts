import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getCatalogueDatabase, HWS10_SKU, type Query } from "./database";
import {
  CATALOGUE_MAX_IMAGE_BYTES,
  type CatalogueActor,
  type CatalogueContent,
  type CatalogueEvent,
  type CatalogueRevision,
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

const seedImage = "/images/products/hws10-float-level-switch.jpg";
const imagePrefix = "/catalogue-image/";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id = z.string().regex(uuid, "Invalid catalogue identifier.");
const text = (max: number) => z.string().trim().min(1).max(max)
  // PostgreSQL JSONB cannot represent NUL or unpaired surrogates.
  .refine((value) => !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]/u.test(value), "Invalid character.");
const actorSchema = z.object({ id: text(200), label: text(200), role: z.enum(["editor", "publisher"]) });
const distinct = (values: string[]) => new Set(values.map((value) => value.toLowerCase())).size === values.length;
const groupSchema = z.object({
  title: text(100),
  rows: z.array(z.object({ label: text(120), value: text(500) }).strict()).min(1).max(20)
    .refine((rows) => distinct(rows.map((row) => row.label)), "Specification labels must be unique within a group."),
}).strict();
const contentSchema = z.object({
  name: text(120),
  summary: text(450),
  specs: z.array(groupSchema).min(1).max(10)
    .refine((groups) => distinct(groups.map((group) => group.title)), "Specification group titles must be unique."),
  image: z.string().refine((image) => image === seedImage || imageId(image) !== null, "Choose the catalogue drawing or upload an image."),
  imageAlt: text(220),
}).strict().refine((content) => JSON.stringify(content).length <= 32_000, "Catalogue content is too long.");
const commandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), expectedHead: id, content: contentSchema }).strict(),
  z.object({ action: z.literal("submit"), expectedHead: id }).strict(),
  z.object({ action: z.literal("publish"), expectedHead: id, expectedSubmission: id }).strict(),
  z.object({ action: z.literal("reject"), expectedHead: id, expectedSubmission: id, reason: text(500) }).strict(),
  z.object({ action: z.literal("rollback"), expectedHead: id, revisionId: id }).strict(),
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
  head: string;
  published_id: string;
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

async function product(query: Query, lock: "share" | "update"): Promise<ProductRow> {
  const [row] = await query<ProductRow>(
    `SELECT head, published_id, draft_id, submitted_id, editable
       FROM catalogue_p0.products WHERE sku = $1 ${lock === "update" ? "FOR UPDATE" : "FOR SHARE"}`,
    [HWS10_SKU],
  );
  if (!row?.published_id) throw new Error("HWS10 catalogue seed is missing.");
  return row;
}

async function snapshot(query: Query, row: ProductRow): Promise<CatalogueState> {
  const pointers = await query<RevisionRow>(
    `SELECT id, content, actor, created_at FROM catalogue_p0.revisions
       WHERE sku = $1 AND id IN ($2, $3, $4)`,
    [HWS10_SKU, row.published_id, row.draft_id, row.submitted_id],
  );
  const history = await query<RevisionRow>(
    `SELECT r.id, r.content, r.actor, r.created_at FROM catalogue_p0.revisions r
       JOIN (
         SELECT revision_id, max(id) AS last_publication FROM catalogue_p0.events
         WHERE sku = $1 AND action IN ('seed','publish','rollback') GROUP BY revision_id
       ) h ON h.revision_id = r.id WHERE r.sku = $1 ORDER BY h.last_publication DESC`,
    [HWS10_SKU],
  );
  const events = await query<EventRow>(
    `SELECT id::text, action, revision_id, asset_id, actor, reason, created_at FROM catalogue_p0.events
       WHERE sku = $1 ORDER BY catalogue_p0.events.id DESC`,
    [HWS10_SKU],
  );
  const byId = new Map(pointers.map((entry) => [entry.id, revision(entry)]));
  const published = byId.get(row.published_id);
  if (!published) throw new Error("HWS10 published revision is missing.");
  return {
    head: row.head,
    published,
    ...(row.draft_id ? { draft: byId.get(row.draft_id) } : {}),
    ...(row.submitted_id ? { submitted: byId.get(row.submitted_id) } : {}),
    history: history.map(revision),
    events: events.map(({ revision_id, asset_id, created_at, ...event }) => ({
      ...event, revisionId: revision_id, assetId: asset_id, createdAt: new Date(created_at).toISOString(),
    })),
  };
}

/** For authenticated editorial routes only; contains unpublished data. */
export async function readCatalogue(): Promise<CatalogueState> {
  const database = await databaseOrThrow();
  return database.transaction(async (query) => snapshot(query, await product(query, "share")));
}

/** For the authenticated workbench; returns the seeded, published pilot inventory. */
export async function readTrialInventory(): Promise<{ sku: string; model: string; editable: boolean }[]> {
  const database = await databaseOrThrow();
  return database.query<{ sku: string; model: string; editable: boolean }>(
    `SELECT sku, model, editable FROM catalogue_p0.products
       WHERE published_id IS NOT NULL ORDER BY editable DESC, model ASC, sku ASC`,
  );
}

/** The public read does not select any working revisions or audit information. */
export async function readPublishedHws10(): Promise<CatalogueContent | null> {
  const database = await getCatalogueDatabase();
  if (!database) return null;
  const [row] = await database.query<{ content: CatalogueContent }>(
    `SELECT r.content FROM catalogue_p0.products p JOIN catalogue_p0.revisions r
       ON r.sku = p.sku AND r.id = p.published_id WHERE p.sku = $1`,
    [HWS10_SKU],
  );
  if (!row) throw new Error("HWS10 published revision is missing.");
  return row.content;
}

async function audit(
  query: Query,
  action: CatalogueEvent["action"],
  actor: CatalogueActor,
  revisionId: string | null,
  reason: string | null = null,
  assetId: string | null = null,
): Promise<void> {
  await query(
    `INSERT INTO catalogue_p0.events (sku, action, revision_id, actor, reason, asset_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
    [HWS10_SKU, action, revisionId, JSON.stringify(actor), reason, assetId],
  );
}

export async function catalogueCommand(actor: CatalogueActor, input: unknown): Promise<CatalogueState> {
  actor = checkedActor(actor);
  const result = commandSchema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new CatalogueError("invalid", `${issue.path.join(".") || "Command"}: ${issue.message}`);
  }
  const command = result.data;
  // Both catalogue roles can prepare a draft. Review decisions require a publisher.
  const reviewerOnly = command.action === "publish" || command.action === "reject" || command.action === "rollback";
  if (reviewerOnly && actor.role !== "publisher") throw new CatalogueError("forbidden", "This account cannot perform that action.");
  const database = await databaseOrThrow();

  return database.transaction(async (query) => {
    const row = await product(query, "update");
    if (!row.editable) throw new CatalogueError("forbidden", "This catalogue product is read-only.");
    if (row.head !== command.expectedHead) {
      throw new CatalogueError("conflict", "The catalogue changed. Refresh before retrying.");
    }

    let revisionId: string;
    let reason: string | null = null;
    switch (command.action) {
      case "save": {
        if (row.submitted_id) throw new CatalogueError("conflict", "Review the current submission before editing it.");
        const assetId = imageId(command.content.image);
        if (assetId) {
          const [asset] = await query<{ id: string }>(`SELECT id FROM catalogue_p0.assets WHERE sku = $1 AND id = $2`, [HWS10_SKU, assetId]);
          if (!asset) throw new CatalogueError("invalid", "The chosen image is not in the catalogue.");
        }
        revisionId = randomUUID();
        await query(
          `INSERT INTO catalogue_p0.revisions (sku, id, content, asset_id, actor) VALUES ($1, $2, $3, $4, $5)`,
          [HWS10_SKU, revisionId, JSON.stringify(command.content), assetId, JSON.stringify(actor)],
        );
        row.draft_id = revisionId;
        break;
      }
      case "submit":
        if (!row.draft_id) throw new CatalogueError("conflict", "Save a draft before submitting it for review.");
        revisionId = row.draft_id;
        row.draft_id = null;
        row.submitted_id = revisionId;
        break;
      case "publish":
      case "reject":
        if (!row.submitted_id || row.submitted_id !== command.expectedSubmission) {
          throw new CatalogueError("conflict", "This revision is not the current submission.");
        }
        revisionId = row.submitted_id;
        row.submitted_id = null;
        if (command.action === "publish") row.published_id = revisionId;
        else {
          row.draft_id = revisionId;
          reason = command.reason;
        }
        break;
      case "rollback": {
        if (row.submitted_id) throw new CatalogueError("conflict", "Resolve the current submission before rolling back.");
        const [historical] = await query<{ revision_id: string }>(
          `SELECT revision_id FROM catalogue_p0.events WHERE sku = $1 AND revision_id = $2
             AND action IN ('seed','publish','rollback') LIMIT 1`, [HWS10_SKU, command.revisionId],
        );
        if (!historical) throw new CatalogueError("not_found", "Only previously published revisions can be restored.");
        if (row.published_id === command.revisionId) throw new CatalogueError("conflict", "This revision is already published.");
        revisionId = command.revisionId;
        row.published_id = revisionId;
        break;
      }
    }

    row.head = randomUUID();
    const updated = await query<{ head: string }>(
      `UPDATE catalogue_p0.products SET head = $2, published_id = $3, draft_id = $4, submitted_id = $5
       WHERE sku = $1 AND head = $6 RETURNING head`,
      [HWS10_SKU, row.head, row.published_id, row.draft_id, row.submitted_id, command.expectedHead],
    );
    if (!updated.length) throw new CatalogueError("conflict", "The catalogue changed. Refresh before retrying.");
    await audit(query, command.action, actor, revisionId, reason);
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

export async function uploadCatalogueAsset(
  actor: CatalogueActor,
  input: { bytes: Uint8Array; contentType: string },
): Promise<{ id: string; image: string; contentType: string }> {
  actor = checkedActor(actor);
  if (typeof input?.contentType !== "string" || !Object.hasOwn(acceptedPictures, input.contentType) ||
      !(input.bytes instanceof Uint8Array) || input.bytes.byteLength < 1 || input.bytes.byteLength > CATALOGUE_MAX_IMAGE_BYTES) {
    throw new CatalogueError("invalid", "Upload a JPEG, PNG or WebP image no larger than 2 MiB.");
  }
  const source = Buffer.from(input.bytes);
  const contentType = input.contentType as keyof typeof acceptedPictures;
  if (!matchesRasterHeader(source, contentType)) {
    throw new CatalogueError("invalid", "The image does not match its declared raster format.");
  }
  const database = await databaseOrThrow();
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
  const assetId = randomUUID();
  await database.transaction(async (query) => {
    const row = await product(query, "update");
    if (!row.editable) throw new CatalogueError("forbidden", "This catalogue product is read-only.");
    await query(
      `INSERT INTO catalogue_p0.assets (sku, id, content_type, bytes) VALUES ($1, $2, $3, decode($4, 'base64'))`,
      [HWS10_SKU, assetId, storedPictureType, encoded.toString("base64")],
    );
    await audit(query, "upload", actor, null, null, assetId);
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
           ON r.sku = p.sku AND r.id = p.published_id WHERE r.sku = a.sku AND r.asset_id = a.id
       )
     )`,
    [assetId, allowPrivate === true],
  );
  return asset ? { bytes: asset.bytes, contentType: asset.content_type } : null;
}
