import "server-only";
import { randomUUID } from "node:crypto";
import { purgeCloudflareZonePaths } from "./cloudflare-edge";
import { getCmsDatabase, type CmsDatabase } from "./database";
import { isValidOverlayLocale } from "./locales";
import { buildAssetDeliveryUrls, clampFocal } from "./media";
import { validateCmsPayload } from "./schemas";
import { prepareCopy, type CopyProposal } from "./assistant-copy";
import type {
  CmsActor,
  CmsArticlePayload,
  CmsAsset,
  CmsAssetKind,
  CmsCommand,
  CmsDocType,
  CmsDocumentDetail,
  CmsDocumentSummary,
  CmsEvent,
  CmsLocaleOverlay,
  CmsOverlayLocale,
  CmsRevision,
  CmsWorkflowStatus,
} from "./types";

export class CmsStoreError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

interface DocumentRow {
  doc_key: string;
  doc_type: CmsDocType;
  slug: string;
  title: string;
  head: string;
  published_id: string | null;
  draft_id: string | null;
  submitted_id: string | null;
  listed: boolean;
  archived: boolean;
  featured_rank: number | null;
  scheduled_at: string | Date | null;
  updated_at: string | Date;
}

interface RevisionRow {
  id: string;
  doc_key: string;
  payload: Record<string, unknown> | string;
  actor: CmsActor | string;
  note: string | null;
  created_at: string | Date;
}

interface EventRow {
  id: string | number;
  doc_key: string | null;
  asset_id: string | null;
  action: CmsEvent["action"];
  revision_id: string | null;
  actor: CmsActor | string;
  reason: string | null;
  meta: Record<string, unknown> | string | null;
  created_at: string | Date;
}

interface AssetRow {
  id: string;
  kind: CmsAssetKind;
  filename: string;
  content_type: string;
  bytes: number;
  width: number | null;
  height: number | null;
  focal_x: number;
  focal_y: number;
  alt_default: string;
  storage_provider: "cloudflare-r2" | "local-r2";
  object_key: string;
  public_url: string | null;
  visibility: "private" | "public";
  actor: CmsActor | string;
  created_at: string | Date;
  updated_at: string | Date;
}

interface LocaleOverlayRow {
  doc_key: string;
  locale: CmsOverlayLocale;
  base_revision_id: string | null;
  translated_fields: Record<string, unknown> | string;
  status: "machine_draft" | "draft" | "published";
  actor: CmsActor | string;
  updated_at: string | Date;
}

function asIso(v: string | Date | null): string {
  if (!v) return "";
  return v instanceof Date ? v.toISOString() : String(v);
}

function parseJson<T>(v: T | string): T {
  return typeof v === "string" ? (JSON.parse(v) as T) : v;
}

function workflowOf(row: DocumentRow): CmsWorkflowStatus {
  if (row.submitted_id) return "review";
  if (row.draft_id) return "draft";
  return "approved";
}

function toSummary(row: DocumentRow): CmsDocumentSummary {
  return {
    docKey: row.doc_key,
    docType: row.doc_type,
    slug: row.slug,
    title: row.title,
    head: row.head,
    workflow: workflowOf(row),
    listed: row.listed,
    archived: row.archived,
    hasPublished: Boolean(row.published_id),
    hasDraft: Boolean(row.draft_id),
    hasSubmitted: Boolean(row.submitted_id),
    featuredRank: row.featured_rank,
    scheduledAt: row.scheduled_at ? asIso(row.scheduled_at) : null,
    updatedAt: asIso(row.updated_at),
  };
}

function toRevision(row: RevisionRow): CmsRevision {
  return {
    id: row.id,
    docKey: row.doc_key,
    payload: parseJson<Record<string, unknown>>(row.payload),
    actor: parseJson<CmsActor>(row.actor),
    note: row.note,
    createdAt: asIso(row.created_at),
  };
}

function toEvent(row: EventRow): CmsEvent {
  return {
    id: String(row.id),
    docKey: row.doc_key,
    assetId: row.asset_id,
    action: row.action,
    revisionId: row.revision_id,
    actor: parseJson<CmsActor>(row.actor),
    reason: row.reason,
    meta: row.meta ? parseJson<Record<string, unknown>>(row.meta) : null,
    createdAt: asIso(row.created_at),
  };
}

function toAsset(row: AssetRow): CmsAsset {
  const focalX = clampFocal(Number(row.focal_x));
  const focalY = clampFocal(Number(row.focal_y));
  return {
    id: row.id,
    kind: row.kind,
    filename: row.filename,
    contentType: row.content_type,
    bytes: Number(row.bytes),
    width: row.width !== null ? Number(row.width) : null,
    height: row.height !== null ? Number(row.height) : null,
    focalX,
    focalY,
    altDefault: row.alt_default,
    storageProvider: row.storage_provider,
    objectKey: row.object_key,
    publicUrl: row.public_url,
    visibility: row.visibility,
    actor: parseJson<CmsActor>(row.actor),
    createdAt: asIso(row.created_at),
    updatedAt: asIso(row.updated_at),
    urls: buildAssetDeliveryUrls({
      id: row.id,
      kind: row.kind,
      focalX,
      focalY,
      publicUrl: row.public_url,
    }),
  };
}

function toOverlay(row: LocaleOverlayRow): CmsLocaleOverlay {
  return {
    docKey: row.doc_key,
    locale: row.locale,
    baseRevisionId: row.base_revision_id,
    translatedFields: parseJson<Record<string, unknown>>(row.translated_fields),
    status: row.status,
    actor: parseJson<CmsActor>(row.actor),
    updatedAt: asIso(row.updated_at),
  };
}

async function requireDb(): Promise<CmsDatabase> {
  const db = await getCmsDatabase();
  if (!db) {
    throw new CmsStoreError(
      "CMS 数据库未就绪（请先在生产数据库执行 docs/cms-p0.sql 迁移）",
      503,
    );
  }
  return db;
}

export function affectedTagsAndPaths(
  docType: CmsDocType,
  slug: string,
  docKey: string,
): { tags: string[]; paths: string[] } {
  switch (docType) {
    case "chrome_theme":
    case "chrome_header":
    case "chrome_footer":
      return {
        tags: ["cms:all", "cms:chrome"],
        paths: [
          "/new",
          "/new/media",
          "/new/industries",
          "/new/engineered-to-outrun",
          "/new/where-to-buy",
          "/new/contact",
        ],
      };
    case "page_home":
      return {
        tags: ["cms:all", "cms:page:home"],
        paths: ["/new"],
      };
    case "page_campaign":
      return {
        tags: ["cms:all", "cms:page:campaign"],
        paths: ["/new/engineered-to-outrun"],
      };
    case "area":
      return {
        tags: ["cms:all", "cms:areas", `cms:doc:${docKey}`],
        paths: [`/new/areas/${slug}`, "/new"],
      };
    case "industry":
      return {
        tags: ["cms:all", "cms:industries", `cms:doc:${docKey}`],
        paths: ["/new/industries", `/new/industries/${slug}`],
      };
    case "product_line":
      return {
        tags: ["cms:all", "cms:products", `cms:doc:${docKey}`],
        paths: [`/new/products/${slug}`],
      };
    case "partner":
      return {
        tags: ["cms:all", "cms:partners"],
        paths: ["/new/where-to-buy"],
      };
    case "article": {
      const isStory = docKey.startsWith("article:story:");
      return {
        tags: ["cms:all", "cms:articles", "cms:page:home", `cms:doc:${docKey}`],
        paths: [
          "/new",
          "/new/media",
          isStory ? `/new/stories/${slug}` : `/new/news/${slug}`,
        ],
      };
    }
    default:
      return {
        tags: ["cms:all", `cms:doc:${docKey}`],
        paths: ["/new"],
      };
  }
}

/* ==========================================================================
   Document Queries
   ========================================================================== */
export async function listCmsDocuments(filter?: {
  docType?: CmsDocType;
  includeArchived?: boolean;
}): Promise<CmsDocumentSummary[]> {
  const db = await requireDb();
  const clauses: string[] = [];
  const params: (string | boolean)[] = [];
  if (filter?.docType) {
    params.push(filter.docType);
    clauses.push(`doc_type = $${params.length}`);
  }
  if (!filter?.includeArchived) {
    clauses.push(`archived = false`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = await db.query<DocumentRow>(
    `SELECT doc_key, doc_type, slug, title, head, published_id, draft_id, submitted_id,
            listed, archived, featured_rank, scheduled_at, updated_at
     FROM cms_p0.documents
     ${where}
     ORDER BY
       CASE doc_type
         WHEN 'page_home' THEN 1
         WHEN 'chrome_theme' THEN 2
         WHEN 'chrome_header' THEN 3
         WHEN 'chrome_footer' THEN 4
         WHEN 'page_campaign' THEN 5
         WHEN 'area' THEN 6
         WHEN 'industry' THEN 7
         WHEN 'product_line' THEN 8
         WHEN 'article' THEN 9
         WHEN 'partner' THEN 10
         ELSE 11
       END,
       COALESCE(featured_rank, 999) ASC,
       updated_at DESC`,
    params,
  );
  return rows.map(toSummary);
}

export async function getCmsDocument(
  docKey: string,
): Promise<CmsDocumentDetail | null> {
  const db = await requireDb();
  const docs = await db.query<DocumentRow>(
    `SELECT doc_key, doc_type, slug, title, head, published_id, draft_id, submitted_id,
            listed, archived, featured_rank, scheduled_at, updated_at
     FROM cms_p0.documents
     WHERE doc_key = $1`,
    [docKey],
  );
  const doc = docs[0];
  if (!doc) return null;

  const revs = await db.query<RevisionRow>(
    `SELECT id, doc_key, payload, actor, note, created_at
     FROM cms_p0.revisions
     WHERE doc_key = $1
     ORDER BY COALESCE(id IN ($2, $3, $4), false) DESC, created_at DESC
     LIMIT 30`,
    [docKey, doc.published_id, doc.draft_id, doc.submitted_id],
  );
  const events = await db.query<EventRow>(
    `SELECT id, doc_key, asset_id, action, revision_id, actor, reason, meta, created_at
     FROM cms_p0.events
     WHERE doc_key = $1
     ORDER BY id DESC
     LIMIT 40`,
    [docKey],
  );

  const history = revs.map(toRevision).sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  const byId = new Map(history.map((r) => [r.id, r]));

  return {
    docKey: doc.doc_key,
    docType: doc.doc_type,
    slug: doc.slug,
    title: doc.title,
    head: doc.head,
    listed: doc.listed,
    archived: doc.archived,
    featuredRank: doc.featured_rank,
    scheduledAt: doc.scheduled_at ? asIso(doc.scheduled_at) : null,
    published: doc.published_id ? byId.get(doc.published_id) : undefined,
    draft: doc.draft_id ? byId.get(doc.draft_id) : undefined,
    submitted: doc.submitted_id ? byId.get(doc.submitted_id) : undefined,
    history,
    events: events.map(toEvent),
  };
}

export async function getCmsRevisionById(
  revisionId: string,
): Promise<CmsRevision | null> {
  const db = await getCmsDatabase();
  if (!db) return null;
  if (!/^[0-9a-f-]{36}$/i.test(revisionId)) return null;
  const rows = await db.query<RevisionRow>(
    `SELECT id, doc_key, payload, actor, note, created_at
     FROM cms_p0.revisions
     WHERE id = $1`,
    [revisionId],
  );
  return rows[0] ? toRevision(rows[0]) : null;
}

/* ==========================================================================
   Create New Entities (Article, Industry, Area, Product Line, Partner)
   ========================================================================== */
export async function createCmsDocument(input: {
  docType: "article" | "industry" | "area" | "product_line" | "partner";
  actor: CmsActor;
  payload: Record<string, unknown>;
  note?: string;
}): Promise<CmsDocumentDetail> {
  const db = await requireDb();
  const validated = validateCmsPayload(input.docType, input.payload);
  if (!validated.ok) {
    throw new CmsStoreError(validated.error, 400);
  }
  const clean = validated.data;

  let docKey = "";
  let slug = "";
  let title = "";
  let featuredRank: number | null = null;

  if (input.docType === "article") {
    const a = clean as unknown as CmsArticlePayload;
    const prefix = a.channel === "story" ? "article:story" : "article:press";
    docKey = `${prefix}:${a.slug}`;
    slug = a.slug;
    title = a.title;
    featuredRank = a.featuredRank ?? null;
  } else if (input.docType === "partner") {
    slug = String(clean.id);
    docKey = `partner:${slug}`;
    title = `${String(clean.name)} (${String(clean.city)}, ${String(clean.country)})`;
  } else if (input.docType === "product_line") {
    slug = String(clean.slug);
    docKey = `product_line:${slug}`;
    title = `${String(clean.shortTitle)} (${String(clean.areaName)})`;
  } else {
    slug = String(clean.slug);
    docKey = `${input.docType}:${slug}`;
    title = String(clean.name || clean.title || slug);
  }

  await db.transaction(async (query) => {
    const existing = await query<{ doc_key: string }>(
      `SELECT doc_key FROM cms_p0.documents WHERE doc_key = $1`,
      [docKey],
    );
    if (existing.length > 0) {
      throw new CmsStoreError(`标识 "${slug}" 已存在，请更换唯一 Slug / ID`, 409);
    }

    const head = randomUUID();
    const revId = randomUUID();
    await query(
      `INSERT INTO cms_p0.documents
         (doc_key, doc_type, slug, title, head, listed, featured_rank)
       VALUES ($1, $2, $3, $4, $5, false, $6)`,
      [docKey, input.docType, slug, title, head, featuredRank],
    );
    await query(
      `INSERT INTO cms_p0.revisions (doc_key, id, payload, actor, note)
       VALUES ($1, $2, ($3::text)::jsonb, ($4::text)::jsonb, $5)`,
      [
        docKey,
        revId,
        JSON.stringify(clean),
        JSON.stringify(input.actor),
        input.note || "新建草稿",
      ],
    );
    await query(
      `UPDATE cms_p0.documents SET draft_id = $2, updated_at = now() WHERE doc_key = $1`,
      [docKey, revId],
    );
    await query(
      `INSERT INTO cms_p0.events (doc_key, action, revision_id, actor)
       VALUES ($1, 'create', $2, ($3::text)::jsonb)`,
      [docKey, revId, JSON.stringify(input.actor)],
    );
  });

  const detail = await getCmsDocument(docKey);
  if (!detail) throw new CmsStoreError("创建后读取失败", 500);
  return detail;
}

export async function createCmsArticle(input: {
  actor: CmsActor;
  payload: CmsArticlePayload;
  note?: string;
}): Promise<CmsDocumentDetail> {
  return createCmsDocument({
    docType: "article",
    actor: input.actor,
    payload: input.payload as unknown as Record<string, unknown>,
    note: input.note,
  });
}

/* ==========================================================================
   CAS + RBAC Workflow State Machine (incl. Scheduled Publish)
   ========================================================================== */
export interface CmsCommandResult {
  document: CmsDocumentDetail;
  revalidatedTags: string[];
  cloudflarePurge?: {
    attempted: boolean;
    ok: boolean;
    purgedCount: number;
    error?: string;
  };
}

export async function executeCmsCommand(input: {
  docKey: string;
  actor: CmsActor;
  command: CmsCommand;
}): Promise<CmsCommandResult> {
  const db = await requireDb();
  const { docKey, actor, command } = input;
  if (actor.source === "assistant") throw new CmsStoreError("助手须通过已确认的文案草稿流程操作。", 403);
  let shouldPurge = false;
  let docTypeForPurge: CmsDocType = "page_home";
  let slugForPurge = "";

  await db.transaction(async (query) => {
    const rows = await query<DocumentRow>(
      `SELECT doc_key, doc_type, slug, title, head, published_id, draft_id, submitted_id,
              listed, archived, featured_rank, scheduled_at, updated_at
       FROM cms_p0.documents
       WHERE doc_key = $1
       FOR UPDATE`,
      [docKey],
    );
    const doc = rows[0];
    if (!doc) {
      throw new CmsStoreError(`文档 ${docKey} 不存在`, 404);
    }
    if (doc.archived && command.action !== "restore") throw new CmsStoreError("请先恢复归档内容。", 409);
    if (doc.head !== command.expectedHead) {
      throw new CmsStoreError(
        "文档已被其他操作更新（CAS 冲突），请刷新最新状态后再试",
        409,
      );
    }
    docTypeForPurge = doc.doc_type;
    slugForPurge = doc.slug;
    const nextHead = randomUUID();

    switch (command.action) {
      case "save": {
        if (doc.submitted_id) {
          throw new CmsStoreError(
            "当前版本正在等待审核，已锁定编辑；请先由发布员审结或驳回后再修改",
            409,
          );
        }
        const validated = validateCmsPayload(doc.doc_type, command.payload);
        if (!validated.ok) {
          throw new CmsStoreError(validated.error, 400);
        }
        const revId = randomUUID();
        const inferredTitle =
          command.title?.trim() ||
          (typeof validated.data.title === "string"
            ? validated.data.title
            : typeof validated.data.shortTitle === "string" &&
                typeof validated.data.areaName === "string"
              ? `${validated.data.shortTitle} (${validated.data.areaName})`
              : typeof validated.data.name === "string"
                ? validated.data.name
                : doc.title);
        const nextFeatured =
          command.featuredRank !== undefined
            ? command.featuredRank
            : typeof validated.data.featuredRank === "number" ||
                validated.data.featuredRank === null
              ? (validated.data.featuredRank as number | null)
              : doc.featured_rank;

        await query(
          `INSERT INTO cms_p0.revisions (doc_key, id, payload, actor, note)
           VALUES ($1, $2, ($3::text)::jsonb, ($4::text)::jsonb, $5)`,
          [
            docKey,
            revId,
            JSON.stringify(validated.data),
            JSON.stringify(actor),
            command.note?.trim() || null,
          ],
        );
        await query(
          `UPDATE cms_p0.documents
           SET draft_id = $2, title = $3, featured_rank = $4, head = $5, updated_at = now()
           WHERE doc_key = $1`,
          [docKey, revId, inferredTitle, nextFeatured, nextHead],
        );
        await query(
          `INSERT INTO cms_p0.events (doc_key, action, revision_id, actor)
           VALUES ($1, 'save', $2, ($3::text)::jsonb)`,
          [docKey, revId, JSON.stringify(actor)],
        );
        break;
      }

      case "discard-draft": {
        if (!doc.draft_id || doc.draft_id !== command.expectedDraft) {
          throw new CmsStoreError("没有可舍弃的匹配草稿", 409);
        }
        const discardedId = doc.draft_id;
        await query(
          `UPDATE cms_p0.documents SET draft_id = NULL, scheduled_at = NULL, head = $2, updated_at = now()
           WHERE doc_key = $1`,
          [docKey, nextHead],
        );
        await query(
          `INSERT INTO cms_p0.events (doc_key, action, revision_id, actor)
           VALUES ($1, 'discard-draft', $2, ($3::text)::jsonb)`,
          [docKey, discardedId, JSON.stringify(actor)],
        );
        break;
      }

      case "submit": {
        if (!doc.draft_id) {
          throw new CmsStoreError("请先保存草稿再提交审核", 400);
        }
        const targetId = doc.draft_id;
        await query(
          `UPDATE cms_p0.documents
           SET draft_id = NULL, submitted_id = $2, head = $3, updated_at = now()
           WHERE doc_key = $1`,
          [docKey, targetId, nextHead],
        );
        await query(
          `INSERT INTO cms_p0.events (doc_key, action, revision_id, actor)
           VALUES ($1, 'submit', $2, ($3::text)::jsonb)`,
          [docKey, targetId, JSON.stringify(actor)],
        );
        break;
      }

      case "schedule": {
        if (actor.role !== "publisher") {
          throw new CmsStoreError("仅发布审核员（publisher）可配置定时上线", 403);
        }
        const pendingId = doc.submitted_id || doc.draft_id;
        if (command.scheduledAt !== null) {
          if (!pendingId) {
            throw new CmsStoreError("请先保存草稿或待审版本后再设置定时上线", 409);
          }
          const parsedDate = new Date(command.scheduledAt);
          if (Number.isNaN(parsedDate.getTime())) {
            throw new CmsStoreError("无效的定时发布时间格式", 400);
          }
          await query(
            `UPDATE cms_p0.documents
             SET scheduled_at = $2::timestamptz, head = $3, updated_at = now()
             WHERE doc_key = $1`,
            [docKey, parsedDate.toISOString(), nextHead],
          );
          await query(
            `INSERT INTO cms_p0.events (doc_key, action, revision_id, actor, meta)
             VALUES ($1, 'save', $2, ($3::text)::jsonb, ($4::text)::jsonb)`,
            [
              docKey,
              pendingId,
              JSON.stringify(actor),
              JSON.stringify({ scheduledAt: parsedDate.toISOString() }),
            ],
          );
        } else {
          await query(
            `UPDATE cms_p0.documents
             SET scheduled_at = NULL, head = $2, updated_at = now()
             WHERE doc_key = $1`,
            [docKey, nextHead],
          );
        }
        break;
      }

      case "publish": {
        if (actor.role !== "publisher") {
          throw new CmsStoreError(
            "仅发布审核员（publisher）可执行上线操作，请先提交审核",
            403,
          );
        }
        const targetId = command.directFromDraft
          ? doc.draft_id || doc.submitted_id
          : doc.submitted_id;
        if (!targetId) {
          throw new CmsStoreError("当前没有待发布版本", 409);
        }
        if (
          command.expectedSubmission &&
          !command.directFromDraft &&
          doc.submitted_id !== command.expectedSubmission
        ) {
          throw new CmsStoreError("待审版本已变更，请刷新后重试", 409);
        }
        await query(
          `UPDATE cms_p0.documents
           SET published_id = $2, draft_id = NULL, submitted_id = NULL, scheduled_at = NULL,
               listed = true, archived = false, head = $3, updated_at = now()
           WHERE doc_key = $1`,
          [docKey, targetId, nextHead],
        );
        await query(
          `INSERT INTO cms_p0.events (doc_key, action, revision_id, actor)
           VALUES ($1, 'publish', $2, ($3::text)::jsonb)`,
          [docKey, targetId, JSON.stringify(actor)],
        );
        shouldPurge = true;
        break;
      }

      case "reject": {
        if (actor.role !== "publisher") {
          throw new CmsStoreError("仅发布审核员可驳回审核", 403);
        }
        const reason = command.reason.trim();
        if (!reason || reason.length > 500) {
          throw new CmsStoreError("请填写 1-500 字的驳回原因", 400);
        }
        if (!doc.submitted_id || doc.submitted_id !== command.expectedSubmission) {
          throw new CmsStoreError("待审版本不存在或已变动", 409);
        }
        const revId = doc.submitted_id;
        await query(
          `UPDATE cms_p0.documents
           SET submitted_id = NULL, draft_id = $2, scheduled_at = NULL, head = $3, updated_at = now()
           WHERE doc_key = $1`,
          [docKey, revId, nextHead],
        );
        await query(
          `INSERT INTO cms_p0.events (doc_key, action, revision_id, actor, reason)
           VALUES ($1, 'reject', $2, ($3::text)::jsonb, $4)`,
          [docKey, revId, JSON.stringify(actor), reason],
        );
        break;
      }

      case "rollback": {
        if (actor.role !== "publisher") {
          throw new CmsStoreError("仅发布审核员可执行版本回滚", 403);
        }
        const exists = await query<{ id: string }>(
          `SELECT id FROM cms_p0.revisions WHERE doc_key = $1 AND id = $2`,
          [docKey, command.revisionId],
        );
        if (!exists.length) {
          throw new CmsStoreError("目标历史版本不存在", 404);
        }
        await query(
          `UPDATE cms_p0.documents
           SET published_id = $2, head = $3, updated_at = now()
           WHERE doc_key = $1`,
          [docKey, command.revisionId, nextHead],
        );
        await query(
          `INSERT INTO cms_p0.events (doc_key, action, revision_id, actor)
           VALUES ($1, 'rollback', $2, ($3::text)::jsonb)`,
          [docKey, command.revisionId, JSON.stringify(actor)],
        );
        shouldPurge = true;
        break;
      }

      case "list":
      case "unlist":
      case "archive":
      case "restore": {
        if (actor.role !== "publisher") {
          throw new CmsStoreError("仅发布审核员可更改上架或归档状态", 403);
        }
        const nextListed =
          command.action === "list"
            ? true
            : command.action === "unlist" || command.action === "archive"
              ? false
              : doc.listed;
        const nextArchived =
          command.action === "archive"
            ? true
            : command.action === "restore"
              ? false
              : doc.archived;
        if (nextListed && !doc.published_id) {
          throw new CmsStoreError("未发布过正式版本的文档无法上架", 400);
        }
        await query(
          `UPDATE cms_p0.documents
           SET listed = $2, archived = $3, head = $4, updated_at = now()
           WHERE doc_key = $1`,
          [docKey, nextListed, nextArchived, nextHead],
        );
        await query(
          `INSERT INTO cms_p0.events (doc_key, action, actor)
           VALUES ($1, $2, ($3::text)::jsonb)`,
          [docKey, command.action, JSON.stringify(actor)],
        );
        shouldPurge = true;
        break;
      }
    }
  });

  const { tags, paths } = affectedTagsAndPaths(docTypeForPurge, slugForPurge, docKey);
  let cloudflarePurge: CmsCommandResult["cloudflarePurge"];
  if (shouldPurge) {
    cloudflarePurge = await purgeCloudflareZonePaths(paths);
    if (cloudflarePurge.attempted) {
      await db.query(
        `INSERT INTO cms_p0.events (doc_key, action, actor, meta)
         VALUES ($1, 'cf-purge', ($2::text)::jsonb, ($3::text)::jsonb)`,
        [docKey, JSON.stringify(actor), JSON.stringify(cloudflarePurge)],
      );
    }
  }

  const updated = await getCmsDocument(docKey);
  if (!updated) throw new CmsStoreError("操作完成后读取失败", 500);
  return {
    document: updated,
    revalidatedTags: shouldPurge ? tags : [],
    cloudflarePurge,
  };
}

export async function writeAssistantCopy(actor: CmsActor, proposals: readonly CopyProposal[], undo = false) {
  const db = await requireDb();
  const assistant = { ...actor, source: "assistant", role: "editor" } as const;
  const keys = new Set(proposals.map(item => item.key));
  if (keys.size !== proposals.length || keys.size > 4 || !keys.size) throw new CmsStoreError("一次只能处理 1–4 个不同文档");
  return db.transaction(async query => {
    const revisions: { key: string; head: string }[] = [];
    for (const proposal of [...proposals].sort((left, right) => left.key.localeCompare(right.key))) {
      const [doc] = await query<DocumentRow>(
        "SELECT * FROM cms_p0.documents WHERE doc_key = $1 FOR UPDATE", [proposal.key]);
      if (!doc || doc.head !== proposal.head || doc.archived || doc.submitted_id || doc.scheduled_at) {
        throw new CmsStoreError("版本已变化或已锁定，请刷新后重新生成建议。", 409);
      }
      const head = randomUUID();
      if (undo) {
        const [event] = await query<EventRow>("SELECT * FROM cms_p0.events WHERE doc_key = $1 ORDER BY id DESC LIMIT 1", [doc.doc_key]);
        const detail = event && toEvent(event);
        if (detail?.action !== "save" || detail.actor.source !== "assistant" || detail.actor.id !== actor.id
          || !doc.draft_id || detail.revisionId !== doc.draft_id || detail.meta?.head !== doc.head) {
          throw new CmsStoreError("只能撤回本人刚应用且未被修改的助手草稿。", 409);
        }
        await query("UPDATE cms_p0.documents SET draft_id = $2, head = $3, updated_at = now() WHERE doc_key = $1",
          [doc.doc_key, typeof detail.meta.previousDraft === "string" ? detail.meta.previousDraft : null, head]);
        await query("INSERT INTO cms_p0.events(doc_key, action, revision_id, actor, reason) VALUES ($1, 'save', $2, ($3::text)::jsonb, $4)",
          [doc.doc_key, doc.draft_id, JSON.stringify(actor), "撤回助手改动"]);
      } else {
        const [base] = await query<RevisionRow>("SELECT * FROM cms_p0.revisions WHERE doc_key = $1 AND id = $2",
          [doc.doc_key, doc.draft_id ?? doc.published_id]);
        const patched = base && prepareCopy(doc.doc_type, toRevision(base).payload, proposal.edits);
        if (!patched || JSON.stringify(patched) === JSON.stringify(toRevision(base).payload)) {
          throw new CmsStoreError("没有有效的文案改动，或建议不符合字段规则。");
        }
        const id = randomUUID();
        await query("INSERT INTO cms_p0.revisions(doc_key, id, payload, actor, note) VALUES ($1, $2, ($3::text)::jsonb, ($4::text)::jsonb, $5)",
          [doc.doc_key, id, JSON.stringify(patched), JSON.stringify(assistant), "网站助手：用户确认文案建议"]);
        await query("UPDATE cms_p0.documents SET draft_id = $2, head = $3, updated_at = now() WHERE doc_key = $1", [doc.doc_key, id, head]);
        await query("INSERT INTO cms_p0.events(doc_key, action, revision_id, actor, meta) VALUES ($1, 'save', $2, ($3::text)::jsonb, ($4::text)::jsonb)",
          [doc.doc_key, id, JSON.stringify(assistant), JSON.stringify({ previousDraft: doc.draft_id, head })]);
      }
      revisions.push({ key: doc.doc_key, head });
    }
    return revisions;
  });
}

/**
 * Promotes all documents whose `scheduled_at <= now()` into published state.
 * Invoked by Cron (`/api/cms/cron/publish`) or manually by a Publisher.
 */
export async function publishDueScheduledDocuments(
  actor: CmsActor = {
    id: "cms-cron",
    label: "定时发布调度器",
    role: "publisher",
    source: "cron",
  },
): Promise<{ publishedDocKeys: string[]; revalidatedTags: string[]; paths: string[] }> {
  const db = await requireDb();
  const due = await db.query<DocumentRow>(
    `SELECT doc_key, doc_type, slug, title, head, published_id, draft_id, submitted_id,
            listed, archived, featured_rank, scheduled_at, updated_at
     FROM cms_p0.documents
     WHERE scheduled_at IS NOT NULL
       AND scheduled_at <= now()
       AND COALESCE(submitted_id, draft_id) IS NOT NULL`,
  );

  const publishedDocKeys: string[] = [];
  const tagsSet = new Set<string>();
  const pathsSet = new Set<string>();

  for (const row of due) {
    try {
      const res = await executeCmsCommand({
        docKey: row.doc_key,
        actor,
        command: {
          action: "publish",
          expectedHead: row.head,
          expectedSubmission: row.submitted_id ?? undefined,
          directFromDraft: Boolean(row.draft_id && !row.submitted_id),
        },
      });
      publishedDocKeys.push(res.document.docKey);
      for (const t of res.revalidatedTags) tagsSet.add(t);
      const affected = affectedTagsAndPaths(row.doc_type, row.slug, row.doc_key);
      for (const p of affected.paths) pathsSet.add(p);
    } catch {
      // Skip concurrent conflict; next tick will retry
    }
  }

  return {
    publishedDocKeys,
    revalidatedTags: Array.from(tagsSet),
    paths: Array.from(pathsSet),
  };
}

/* ==========================================================================
   6-Locale MSM Sparse Overlays (`cms_p0.locale_overlays`)
   ========================================================================== */
export async function listLocaleOverlays(
  docKey: string,
): Promise<CmsLocaleOverlay[]> {
  const db = await requireDb();
  const rows = await db.query<LocaleOverlayRow>(
    `SELECT doc_key, locale, base_revision_id, translated_fields, status, actor, updated_at
     FROM cms_p0.locale_overlays
     WHERE doc_key = $1
     ORDER BY locale ASC`,
    [docKey],
  );
  return rows.map(toOverlay);
}

export async function getPublishedLocaleOverlay(
  docKey: string,
  locale: CmsOverlayLocale,
): Promise<CmsLocaleOverlay | null> {
  const db = await getCmsDatabase();
  if (!db) return null;
  const rows = await db.query<LocaleOverlayRow>(
    `SELECT doc_key, locale, base_revision_id, translated_fields, status, actor, updated_at
     FROM cms_p0.locale_overlays
     WHERE doc_key = $1 AND locale = $2 AND status = 'published'`,
    [docKey, locale],
  );
  return rows[0] ? toOverlay(rows[0]) : null;
}

export async function upsertLocaleOverlay(input: {
  docKey: string;
  locale: CmsOverlayLocale;
  translatedFields: Record<string, string>;
  status: "machine_draft" | "draft" | "published";
  actor: CmsActor;
}): Promise<{ overlay: CmsLocaleOverlay; revalidatedTags: string[] }> {
  const db = await requireDb();
  if (!isValidOverlayLocale(input.locale)) {
    throw new CmsStoreError(`不支持的目标语言：${input.locale}`, 400);
  }
  if (input.status === "published" && input.actor.role !== "publisher") {
    throw new CmsStoreError("仅发布审核员可发布多语言译文上线", 403);
  }

  const doc = await getCmsDocument(input.docKey);
  if (!doc) {
    throw new CmsStoreError(`文档 ${input.docKey} 不存在`, 404);
  }
  const baseRevisionId = doc.published?.id ?? doc.draft?.id ?? null;

  const cleanMap: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.translatedFields)) {
    if (typeof v === "string" && v.trim().length > 0 && k.length <= 200) {
      cleanMap[k] = v.trim().slice(0, 3000);
    }
  }

  await db.query(
    `INSERT INTO cms_p0.locale_overlays
       (doc_key, locale, base_revision_id, translated_fields, status, actor, updated_at)
     VALUES ($1, $2, $3, ($4::text)::jsonb, $5, ($6::text)::jsonb, now())
     ON CONFLICT (doc_key, locale) DO UPDATE SET
       base_revision_id = EXCLUDED.base_revision_id,
       translated_fields = EXCLUDED.translated_fields,
       status = EXCLUDED.status,
       actor = EXCLUDED.actor,
       updated_at = now()`,
    [
      input.docKey,
      input.locale,
      baseRevisionId,
      JSON.stringify(cleanMap),
      input.status,
      JSON.stringify(input.actor),
    ],
  );

  const rows = await db.query<LocaleOverlayRow>(
    `SELECT doc_key, locale, base_revision_id, translated_fields, status, actor, updated_at
     FROM cms_p0.locale_overlays
     WHERE doc_key = $1 AND locale = $2`,
    [input.docKey, input.locale],
  );
  if (!rows[0]) throw new CmsStoreError("译文保存失败", 500);

  const affected = affectedTagsAndPaths(doc.docType, doc.slug, doc.docKey);
  if (input.status === "published") {
    await purgeCloudflareZonePaths(affected.paths).catch(() => undefined);
  }

  return {
    overlay: toOverlay(rows[0]),
    revalidatedTags: input.status === "published" ? affected.tags : [],
  };
}

export async function getLocaleCoverageSummary(): Promise<
  Record<string, Record<CmsOverlayLocale, "machine_draft" | "draft" | "published">>
> {
  const db = await requireDb();
  const rows = await db.query<{
    doc_key: string;
    locale: CmsOverlayLocale;
    status: "machine_draft" | "draft" | "published";
  }>(`SELECT doc_key, locale, status FROM cms_p0.locale_overlays`);
  const map: Record<
    string,
    Record<CmsOverlayLocale, "machine_draft" | "draft" | "published">
  > = {};
  for (const row of rows) {
    (map[row.doc_key] ??= {} as Record<
      CmsOverlayLocale,
      "machine_draft" | "draft" | "published"
    >)[row.locale] = row.status;
  }
  return map;
}

/* ==========================================================================
   Asset Repository (Cloudflare R2 + Focal Point Metadata)
   ========================================================================== */
export async function listCmsAssets(kind?: CmsAssetKind): Promise<CmsAsset[]> {
  const db = await requireDb();
  const rows = kind
    ? await db.query<AssetRow>(
        `SELECT * FROM cms_p0.assets WHERE kind = $1 ORDER BY created_at DESC LIMIT 200`,
        [kind],
      )
    : await db.query<AssetRow>(
        `SELECT * FROM cms_p0.assets ORDER BY created_at DESC LIMIT 200`,
      );
  return rows.map(toAsset);
}

export async function getCmsAsset(id: string): Promise<CmsAsset | null> {
  const db = await getCmsDatabase();
  if (!db) return null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = await db.query<AssetRow>(
    `SELECT * FROM cms_p0.assets WHERE id = $1`,
    [id],
  );
  return rows[0] ? toAsset(rows[0]) : null;
}

export async function createCmsAssetRecord(input: {
  id?: string;
  kind: CmsAssetKind;
  filename: string;
  contentType: string;
  bytes: number;
  width?: number | null;
  height?: number | null;
  focalX?: number;
  focalY?: number;
  altDefault?: string;
  storageProvider: "cloudflare-r2" | "local-r2";
  objectKey: string;
  publicUrl: string | null;
  visibility?: "private" | "public";
  actor: CmsActor;
}): Promise<CmsAsset> {
  const db = await requireDb();
  const id = input.id || randomUUID();
  const fx = clampFocal(input.focalX ?? 0.5);
  const fy = clampFocal(input.focalY ?? 0.5);

  await db.transaction(async (query) => {
    await query(
      `INSERT INTO cms_p0.assets
         (id, kind, filename, content_type, bytes, width, height, focal_x, focal_y,
          alt_default, storage_provider, object_key, public_url, visibility, actor)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, ($15::text)::jsonb)`,
      [
        id,
        input.kind,
        input.filename.slice(0, 220),
        input.contentType,
        Math.max(0, Math.round(input.bytes)),
        input.width ?? null,
        input.height ?? null,
        fx,
        fy,
        (input.altDefault || input.filename).slice(0, 220),
        input.storageProvider,
        input.objectKey,
        input.kind === "document" ? null : input.publicUrl,
        input.kind === "document" ? "private" : input.visibility || "public",
        JSON.stringify(input.actor),
      ],
    );
    await query(
      `INSERT INTO cms_p0.events (asset_id, action, actor, meta)
       VALUES ($1, 'upload', ($2::text)::jsonb, ($3::text)::jsonb)`,
      [
        id,
        JSON.stringify(input.actor),
        JSON.stringify({
          provider: input.storageProvider,
          kind: input.kind,
          bytes: input.bytes,
        }),
      ],
    );
  });

  const asset = await getCmsAsset(id);
  if (!asset) throw new CmsStoreError("资产记录创建失败", 500);
  return asset;
}

export async function updateCmsAsset(input: {
  id: string;
  focalX?: number;
  focalY?: number;
  altDefault?: string;
  visibility?: "private" | "public";
  actor: CmsActor;
}): Promise<CmsAsset> {
  const db = await requireDb();
  const existing = await getCmsAsset(input.id);
  if (!existing) {
    throw new CmsStoreError("资产不存在", 404);
  }
  const nextFx =
    input.focalX !== undefined ? clampFocal(input.focalX) : existing.focalX;
  const nextFy =
    input.focalY !== undefined ? clampFocal(input.focalY) : existing.focalY;
  const nextAlt =
    input.altDefault !== undefined
      ? input.altDefault.trim().slice(0, 220)
      : existing.altDefault;
  if (input.visibility !== undefined && input.actor.role !== "publisher") {
    throw new CmsStoreError("仅管理员可更改公开状态", 403);
  }
  const nextVis = input.visibility ?? existing.visibility;

  await db.transaction(async (query) => {
    await query(
      `UPDATE cms_p0.assets
       SET focal_x = $2, focal_y = $3, alt_default = $4, visibility = COALESCE($5, visibility), updated_at = now()
       WHERE id = $1`,
      [input.id, nextFx, nextFy, nextAlt, input.visibility ?? null],
    );
    await query(
      `INSERT INTO cms_p0.events (asset_id, action, actor, meta)
       VALUES ($1, 'asset-update', ($2::text)::jsonb, ($3::text)::jsonb)`,
      [
        input.id,
        JSON.stringify(input.actor),
        JSON.stringify({ focalX: nextFx, focalY: nextFy, visibility: nextVis }),
      ],
    );
  });

  const updated = await getCmsAsset(input.id);
  if (!updated) throw new CmsStoreError("资产更新失败", 500);
  return updated;
}
