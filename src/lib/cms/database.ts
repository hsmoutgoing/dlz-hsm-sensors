import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { newFreshPageData } from "@/lib/new-fresh/data";
import {
  businessAreasMap,
  channelPartners,
  getIndustryDetail,
  industryDirectory,
  outrunCampaignData,
  pressReleases,
  productLinesMap,
  storiesMap,
} from "@/lib/new-fresh/subpages-data";
import {
  DEFAULT_CMS_THEME,
  type CmsActor,
  type CmsArticlePayload,
  type CmsDocType,
  type CmsHomePagePayload,
  type CmsProductLinePayload,
} from "./types";

type Parameter = string | number | boolean | null;
export type CmsQuery = <Row extends object = Record<string, never>>(
  text: string,
  parameters?: Parameter[],
) => Promise<Row[]>;

export interface CmsDatabase {
  mode: "cloud-postgres" | "local-pglite";
  close(): Promise<void>;
  query: CmsQuery;
  transaction<T>(fn: (query: CmsQuery) => Promise<T>): Promise<T>;
}

type Configuration = { url: string } | { directory: string };

function configuration(): Configuration | null {
  const url =
    process.env.CMS_DATABASE_URL?.trim() ||
    process.env.CATALOGUE_DATABASE_URL?.trim();
  if (url) return { url };
  if (process.env.VERCEL === "1") return null;
  return {
    directory: resolve(process.env.HSM_CMS_LOCAL_DIR?.trim() || ".cms-p0"),
  };
}

export function getCmsDatabaseMode():
  | "cloud-postgres"
  | "local-pglite"
  | "disabled" {
  const cfg = configuration();
  if (!cfg) return "disabled";
  return "url" in cfg ? "cloud-postgres" : "local-pglite";
}

const seedActor: CmsActor = {
  id: "cms-seed",
  label: "CMS 初始化种子",
  role: "publisher",
  source: "seed",
};

/** Default PIM SKU bindings connecting flagship /new product lines to real HSM 66-product catalogue SKUs. */
const DEFAULT_PRODUCT_LINE_SKUS: Record<string, string[]> = {
  gofa: [
    "mps10-rod-displacement-transducer",
    "mds10-draw-wire-transducer",
    "mms10-magnetostrictive-displacement-transducer",
  ],
  "emax-3": [
    "hws10-float-level-switch",
    "hsm10-thermal-flow-switch",
    "s400-flow-controller",
  ],
  genix: [
    "dog200-dissolved-oxygen-meter",
    "phg-2091pro-ph-orp-controller",
    "hsm1000-long-range-methane-detector",
  ],
  azipod: [
    "hsm20-thermal-flow-switch-dual",
    "hsm30-thermal-flow-switch-digital",
    "hws10-float-level-switch",
  ],
  "digital-powertrain": [
    "hsm30-thermal-flow-switch-digital",
    "er-displacement-sensor",
    "esc-displacement-sensor",
  ],
};

interface SeedDoc {
  docKey: string;
  docType: CmsDocType;
  slug: string;
  title: string;
  featuredRank: number | null;
  payload: Record<string, unknown>;
}

export function buildInitialSeedDocuments(): SeedDoc[] {
  const homePayload: CmsHomePagePayload = {
    hero: newFreshPageData.hero,
    industries: newFreshPageData.industries,
    highlights: newFreshPageData.highlights,
    stories: { ...newFreshPageData.stories, feedMode: "curated" },
    news: { ...newFreshPageData.news, feedMode: "curated" },
    technology: newFreshPageData.technology,
    contact: newFreshPageData.contact,
    hiddenBlocks: [],
  };

  const docs: SeedDoc[] = [
    {
      docKey: "chrome:theme",
      docType: "chrome_theme",
      slug: "theme",
      title: "全局品牌视觉与主题色（B1 工业蓝）",
      featuredRank: null,
      payload: DEFAULT_CMS_THEME as unknown as Record<string, unknown>,
    },
    {
      docKey: "chrome:header",
      docType: "chrome_header",
      slug: "header",
      title: "全局顶栏、Explore Mega-Menu 与搜索热词",
      featuredRank: null,
      payload: newFreshPageData.header as unknown as Record<string, unknown>,
    },
    {
      docKey: "chrome:footer",
      docType: "chrome_footer",
      slug: "footer",
      title: "全局页脚导航、Slogan 与法务链接",
      featuredRank: null,
      payload: newFreshPageData.footer as unknown as Record<string, unknown>,
    },
    {
      docKey: "page:home",
      docType: "page_home",
      slug: "home",
      title: "官网首页 (/new)",
      featuredRank: null,
      payload: homePayload as unknown as Record<string, unknown>,
    },
    {
      docKey: "page:campaign:engineered-to-outrun",
      docType: "page_campaign",
      slug: "engineered-to-outrun",
      title: "品牌战役页 (/new/engineered-to-outrun)",
      featuredRank: null,
      payload: outrunCampaignData as unknown as Record<string, unknown>,
    },
  ];

  // 6 Business Areas
  Object.values(businessAreasMap).forEach((area, idx) => {
    docs.push({
      docKey: `area:${area.slug}`,
      docType: "area",
      slug: area.slug,
      title: area.name,
      featuredRank: idx + 1,
      payload: area as unknown as Record<string, unknown>,
    });
  });

  // 18 Industries
  industryDirectory.forEach((sector, idx) => {
    const detail = getIndustryDetail(sector.slug);
    docs.push({
      docKey: `industry:${sector.slug}`,
      docType: "industry",
      slug: sector.slug,
      title: detail.name,
      featuredRank: idx + 1,
      payload: {
        ...detail,
        linkedCatalogueSkus:
          sector.slug === "data-centers"
            ? ["hsm30-thermal-flow-switch-digital", "hws10-float-level-switch"]
            : [],
      } as unknown as Record<string, unknown>,
    });
  });

  // 5 Flagship Product Lines (pre-bound to real 66-SKU HSM Catalogue models)
  Object.values(productLinesMap).forEach((product, idx) => {
    const payload: CmsProductLinePayload = {
      ...product,
      downloads: [],
      linkedCatalogueSkus: DEFAULT_PRODUCT_LINE_SKUS[product.slug] ?? [],
      syncCatalogueSpecs: true,
    };
    docs.push({
      docKey: `product_line:${product.slug}`,
      docType: "product_line",
      slug: product.slug,
      title: `${product.shortTitle} (${product.areaName})`,
      featuredRank: idx + 1,
      payload: payload as unknown as Record<string, unknown>,
    });
  });

  // 3 Stories
  Object.values(storiesMap).forEach((story, idx) => {
    const articlePayload: CmsArticlePayload = {
      channel: "story",
      slug: story.slug,
      categoryLabel: story.category,
      title: story.title,
      dateLabel: story.dateIso,
      dateIso: story.dateIso,
      readTime: story.readTime,
      excerpt: story.deck,
      imageSrc: story.heroImage,
      imageAlt: story.heroAlt,
      pullQuote: story.secondaryBanner.heading,
      sectionImages: story.sections
        .filter((s) => Boolean(s.imageSrc))
        .map((s) => ({ src: s.imageSrc!, alt: s.imageAlt || s.heading })),
      careersBannerImage: story.secondaryBanner.imageSrc,
      hubBannerImage: story.hubBannerImage,
      highlights: [...story.takeaways],
      paragraphs: story.sections.flatMap((sec) => [
        `## ${sec.heading}`,
        ...sec.paragraphs,
      ]),
      downloads: [],
      featuredOnHome: idx < 3,
      featuredRank: idx < 3 ? idx + 1 : null,
    };
    docs.push({
      docKey: `article:story:${story.slug}`,
      docType: "article",
      slug: story.slug,
      title: story.title,
      featuredRank: idx < 3 ? idx + 1 : null,
      payload: articlePayload as unknown as Record<string, unknown>,
    });
  });

  // 18 Press Releases (6 Group + 6 Trade + 6 Ad-hoc)
  pressReleases.forEach((pr, idx) => {
    const fallbackImg =
      pr.imageSrc ||
      "https://hsm-media.caraicrm.com/tier1/camp-xiamen-lab.jpg";
    const articlePayload: CmsArticlePayload = {
      channel: `press_${pr.tab}`,
      slug: pr.slug,
      categoryLabel: pr.categoryLabel,
      title: pr.title,
      dateLabel: pr.dateIso,
      dateIso: pr.dateIso,
      location: pr.location,
      excerpt: pr.highlights[0] || pr.paragraphs[0] || pr.title,
      imageSrc: fallbackImg,
      imageAlt: pr.imageAlt,
      graphicLines: pr.graphicLines ? [pr.graphicLines[0], pr.graphicLines[1]] : undefined,
      highlights: [...pr.highlights],
      paragraphs: [...pr.paragraphs],
      downloads: [],
      featuredOnHome: pr.tab === "group" && idx < 6,
      featuredRank: pr.tab === "group" && idx < 6 ? idx + 1 : null,
    };
    docs.push({
      docKey: `article:press:${pr.slug}`,
      docType: "article",
      slug: pr.slug,
      title: pr.title,
      featuredRank: pr.tab === "group" && idx < 6 ? idx + 1 : null,
      payload: articlePayload as unknown as Record<string, unknown>,
    });
  });

  // 12 Global Channel Partners
  channelPartners.forEach((partner, idx) => {
    docs.push({
      docKey: `partner:${partner.id}`,
      docType: "partner",
      slug: partner.id,
      title: `${partner.name} (${partner.city}, ${partner.country})`,
      featuredRank: idx + 1,
      payload: partner as unknown as Record<string, unknown>,
    });
  });

  return docs;
}

/**
 * 1-RTT fast-path idempotent seeder:
 * Fetches all existing doc_keys in a single query and only inserts missing
 * seed records (batching inside one transaction so warm restarts cost 1 RTT).
 */
async function seedCms(database: CmsDatabase): Promise<void> {
  const docs = buildInitialSeedDocuments();
  const existingRows = await database.query<{ doc_key: string }>(
    `SELECT doc_key FROM cms_p0.documents`,
  );
  const existingKeys = new Set(existingRows.map((r) => r.doc_key));
  const missing = docs.filter((d) => !existingKeys.has(d.docKey));
  if (missing.length === 0) return;

  await database.transaction(async (query) => {
    for (const doc of missing) {
      const inserted = await query<{ doc_key: string }>(
        `INSERT INTO cms_p0.documents (doc_key, doc_type, slug, title, head, listed, featured_rank)
         VALUES ($1, $2, $3, $4, $5, true, $6)
         ON CONFLICT (doc_key) DO NOTHING
         RETURNING doc_key`,
        [
          doc.docKey,
          doc.docType,
          doc.slug,
          doc.title,
          randomUUID(),
          doc.featuredRank,
        ],
      );
      if (!inserted.length) continue;

      const revId = randomUUID();
      await query(
        `INSERT INTO cms_p0.revisions (doc_key, id, payload, actor, note)
         VALUES ($1, $2, ($3::text)::jsonb, ($4::text)::jsonb, $5)`,
        [
          doc.docKey,
          revId,
          JSON.stringify(doc.payload),
          JSON.stringify(seedActor),
          "Initial 1:1 /new seed",
        ],
      );
      await query(
        `UPDATE cms_p0.documents SET published_id = $2 WHERE doc_key = $1`,
        [doc.docKey, revId],
      );
      await query(
        `INSERT INTO cms_p0.events (doc_key, action, revision_id, actor)
         VALUES ($1, 'seed', $2, ($3::text)::jsonb)`,
        [doc.docKey, revId, JSON.stringify(seedActor)],
      );
    }
  });
}

function localQuery(connection: Pick<PGlite, "query">): CmsQuery {
  return async <Row extends object>(
    text: string,
    parameters: Parameter[] = [],
  ) => (await connection.query<Row>(text, parameters)).rows;
}

async function openCmsDatabase(config: Configuration): Promise<CmsDatabase | null> {
  if ("url" in config) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(config.url, {
      prepare: false,
      max: 3,
      idle_timeout: 20,
      connect_timeout: 12,
    });
    const database: CmsDatabase = {
      mode: "cloud-postgres",
      close: () => sql.end({ timeout: 1 }),
      query: async <Row extends object>(
        text: string,
        parameters: Parameter[] = [],
      ) => [...(await sql.unsafe<Row[]>(text, parameters))],
      transaction: async <T>(fn: (query: CmsQuery) => Promise<T>): Promise<T> => {
        const result = await sql.begin(async (tx) => ({
          value: await fn(
            async <Row extends object>(
              text: string,
              parameters: Parameter[] = [],
            ) => [...(await tx.unsafe<Row[]>(text, parameters))],
          ),
        }));
        return result.value;
      },
    };
    try {
      const check = await database.query<{ exists: string | null }>(
        `SELECT to_regclass('cms_p0.documents')::text AS exists`,
      );
      if (!check[0]?.exists) {
        await sql.end({ timeout: 1 });
        return null;
      }
      await seedCms(database);
      return database;
    } catch (err) {
      console.error("[cms] cloud PostgreSQL open/seed failed:", err);
      await sql.end({ timeout: 1 }).catch(() => undefined);
      return null;
    }
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const schema = await readFile(resolve("docs/cms-p0.sql"), "utf8");
  await mkdir(config.directory, { recursive: true, mode: 0o700 });
  const local = await PGlite.create(config.directory);
  const database: CmsDatabase = {
    mode: "local-pglite",
    close: () => local.close(),
    query: localQuery(local),
    transaction: (fn) => local.transaction((tx) => fn(localQuery(tx))),
  };
  try {
    await local.exec(schema);
    await seedCms(database);
    return database;
  } catch (error) {
    await local.close();
    throw error;
  }
}

const cache = globalThis as typeof globalThis & {
  hsmCmsDatabases?: Map<string, Promise<CmsDatabase | null>>;
};

export async function getCmsDatabase(): Promise<CmsDatabase | null> {
  const config = configuration();
  if (!config) return null;
  const key = "url" in config ? `pg:${config.url}` : `local:${config.directory}`;
  const databases = (cache.hsmCmsDatabases ??= new Map());
  let pending = databases.get(key);
  if (!pending) {
    pending = openCmsDatabase(config).then(database => {
      if (!database) databases.delete(key);
      return database;
    }).catch((error: unknown) => {
      databases.delete(key);
      throw error;
    });
    databases.set(key, pending);
  }
  return pending;
}
