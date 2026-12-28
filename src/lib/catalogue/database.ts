import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { withdrawnModels } from './range';
import { products } from "../products";
import { chineseCatalogueContent } from './localized-content';
import { HWS10_DEFAULT_SUMMARY, type CatalogueActor, type CatalogueContent } from "./types";

type Parameter = string | boolean | null;
export type Query = <Row extends object = Record<string, never>>(
  text: string,
  parameters?: Parameter[],
) => Promise<Row[]>;

type Database = {
  close(): Promise<void>;
  query: Query;
  transaction<T>(fn: (query: Query) => Promise<T>): Promise<T>;
};

type Configuration = { url: string } | { directory: string };

function configuration(): Configuration | null {
  const url = process.env.CATALOGUE_DATABASE_URL?.trim();
  if (url) return { url };
  if (process.env.NODE_ENV !== "development") return null;
  return { directory: resolve(process.env.HSM_CATALOGUE_LOCAL_DIR?.trim() || ".catalogue-p0") };
}

export function isCatalogueEnabled(): boolean {
  return configuration() !== null;
}

export const HWS10_SKU = "hws10-float-level-switch";
const rangeActor = { id: 'catalogue-range-20261225', label: '产品目录调整', role: 'publisher' };
const importActor: CatalogueActor = { id: "catalogue-seed", label: "Catalogue import", role: "publisher" };

export async function seedCatalogue(database: Database, mode: 'local' | 'managed' | 'rollout'): Promise<void> {
  await database.transaction(async (query) => {
    for (const product of products) {
      const vibration = product.category === 'vibration';
      if (mode === 'managed' && vibration) continue;
      if (mode === 'rollout' && !vibration) continue;
      const flagship = product.slug === HWS10_SKU;
      // A legacy row has no category. Only initialize its listing once; preserve
      // all version pointers and never relist a product an administrator removed.
      await query(`UPDATE catalogue_p0.products SET category = $2, editable = true,
        listed = published_id IS NOT NULL WHERE sku = $1 AND category IS NULL`, [product.slug, product.category]);
      const inserted = await query<{ sku: string }>(
        `INSERT INTO catalogue_p0.products (sku, model, category, editable, head)
         VALUES ($1, $2, $3, true, $4) ON CONFLICT (sku) DO NOTHING RETURNING sku`,
        [product.slug, product.model, product.category, randomUUID()],
      );
      const listed = !withdrawnModels.has(product.model);
      let upgradeWiredSeed = false;
      if (!inserted.length) {
        if (product.slug !== 'hsmwz-121' || mode !== 'local') continue;
        const moved = await query<{ imported: boolean }>(
          `UPDATE catalogue_p0.products AS wired SET category = $2, head = gen_random_uuid()
           WHERE sku = $1 AND category = 'iot' AND model = 'HSMWZ-121'
           RETURNING EXISTS (
             SELECT 1 FROM catalogue_p0.events AS event
             WHERE event.sku = wired.sku AND event.action = 'seed' AND event.revision_id = wired.published_id
               AND event.actor->>'id' IN ($3, $4)
           ) AS imported`,
          [product.slug, product.category, rangeActor.id, importActor.id],
        );
        if (!moved[0]?.imported) continue;
        upgradeWiredSeed = true;
      }
      const id = randomUUID();
      const content: CatalogueContent = {
        name: product.name,
        summary: flagship ? HWS10_DEFAULT_SUMMARY : product.summary,
        specs: product.specs.map(({ title, rows }) => ({ title, rows: rows.map((row) => ({ ...row })) })),
        image: product.image,
        imageAlt: flagship
          ? "Manufacturer’s catalogue drawing of the HWS10 flange-mounted configuration"
          : `${product.model} ${product.name}`,
      };
      await query(
        `INSERT INTO catalogue_p0.revisions (sku, id, content, actor) VALUES ($1, $2, $3, $4)`,
        [product.slug, id, JSON.stringify({ ...chineseCatalogueContent(content), english: content }), JSON.stringify(importActor)],
      );
      if (mode === 'rollout') {
        await query(`UPDATE catalogue_p0.products SET draft_id = $2 WHERE sku = $1`, [product.slug, id]);
        await query(`INSERT INTO catalogue_p0.events (sku, action, revision_id, actor) VALUES ($1, 'create', $2, $3)`,
          [product.slug, id, JSON.stringify(importActor)]);
        continue;
      }
      if (upgradeWiredSeed) {
        await query(`UPDATE catalogue_p0.products SET published_id = $2 WHERE sku = $1`, [product.slug, id]);
      } else {
        await query(`UPDATE catalogue_p0.products SET published_id = $2, listed = $3 WHERE sku = $1`, [product.slug, id, listed]);
      }
      await query(`INSERT INTO catalogue_p0.events (sku, action, revision_id, actor) VALUES ($1, 'seed', $2, $3)`,
        [product.slug, id, JSON.stringify(!listed || product.slug === 'hsmwz-121' ? rangeActor : importActor)]);
    }
    if (mode !== 'managed') await withdrawRetiredModels(query);
  });
}

async function withdrawRetiredModels(query: Query) {
  const retired = products.filter(item => withdrawnModels.has(item.model)).map(item => item.slug);
  await query(
    `WITH removed AS (
      UPDATE catalogue_p0.products AS product SET listed = false, head = gen_random_uuid()
      WHERE listed AND sku IN (SELECT jsonb_array_elements_text($1::jsonb))
        AND NOT EXISTS (
          SELECT 1 FROM catalogue_p0.events AS event
          WHERE event.sku = product.sku AND event.actor->>'id' = $2
            AND event.action IN ('seed', 'unlist')
        )
      RETURNING sku
    ) INSERT INTO catalogue_p0.events (sku, action, actor) SELECT sku, 'unlist', $3 FROM removed`,
    [JSON.stringify(retired), rangeActor.id, JSON.stringify(rangeActor)],
  );
}

function localQuery(connection: Pick<PGlite, "query">): Query {
  return async <Row extends object>(text: string, parameters: Parameter[] = []) =>
    (await connection.query<Row>(text, parameters)).rows;
}

export function openCatalogueRollout() {
  const config = configuration();
  if (!config || !('url' in config)) throw new Error('Missing catalogue database URL');
  return openDatabase(config, 'rollout');
}

async function openDatabase(config: Configuration, mode: 'managed' | 'rollout' = 'managed'): Promise<Database> {
  if ("url" in config) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(config.url, { prepare: false, max: 2, idle_timeout: 20, connect_timeout: 10 });
    const database: Database = {
      close: () => sql.end({ timeout: 1 }),
      query: async <Row extends object>(text: string, parameters: Parameter[] = []) =>
        [...await sql.unsafe<Row[]>(text, parameters)],
      transaction: async <T>(fn: (query: Query) => Promise<T>): Promise<T> => {
        const result = await sql.begin(async (tx) => ({ value: await fn(
          async <Row extends object>(text: string, parameters: Parameter[] = []) =>
            [...await tx.unsafe<Row[]>(text, parameters)],
        ) }));
        return result.value;
      },
    };
    try {
      await seedCatalogue(database, mode);
      return database;
    } catch (error) {
      await sql.end({ timeout: 1 });
      throw error;
    }
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const schema = await readFile(resolve("docs/catalogue-p0.sql"), "utf8");
  await mkdir(config.directory, { recursive: true, mode: 0o700 });
  const local = await PGlite.create(config.directory);
  const database: Database = {
    close: () => local.close(),
    query: localQuery(local),
    transaction: (fn) => local.transaction((tx) => fn(localQuery(tx))),
  };
  try {
    await local.exec(schema);
    await seedCatalogue(database, 'local');
    return database;
  } catch (error) {
    await local.close();
    throw error;
  }
}

// Next dev may reload the module while requests still share one embedded DB.
// Retaining the client per directory avoids opening competing PGlite instances.
const cache = globalThis as typeof globalThis & {
  hsmCatalogueDatabases?: Map<string, Promise<Database>>;
  hsmLocalCatalogueVersions?: Map<string, string>;
};
const localCatalogueVersion = '2026-12-26-vibration';

export async function getCatalogueDatabase(): Promise<Database | null> {
  const config = configuration();
  if (!config) return null;
  const key = "url" in config ? `pg:${config.url}` : `local:${config.directory}`;
  const databases = cache.hsmCatalogueDatabases ??= new Map<string, Promise<Database>>();
  const versions = cache.hsmLocalCatalogueVersions ??= new Map<string, string>();
  const existing = databases.get(key);
  if (existing && ('url' in config || versions.get(key) === localCatalogueVersion)) return existing;

  const ready = existing ? existing.then(async database => {
    await seedCatalogue(database, 'local');
    return database;
  }) : openDatabase(config);
  if ('directory' in config) versions.set(key, localCatalogueVersion);
  const pending = ready.catch((error: unknown) => {
    if (existing) databases.set(key, existing);
    else databases.delete(key);
    versions.delete(key);
    throw error;
  });
  databases.set(key, pending);
  return pending;
}
