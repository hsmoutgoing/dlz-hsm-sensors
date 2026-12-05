import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { PGlite } from "@electric-sql/pglite";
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
const importActor: CatalogueActor = { id: "catalogue-seed", label: "Catalogue import", role: "publisher" };

async function seed(database: Database): Promise<void> {
  await database.transaction(async (query) => {
    for (const product of products) {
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
      if (!inserted.length) continue;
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
      await query(`UPDATE catalogue_p0.products SET published_id = $2, listed = true WHERE sku = $1`, [product.slug, id]);
      await query(`INSERT INTO catalogue_p0.events (sku, action, revision_id, actor) VALUES ($1, 'seed', $2, $3)`,
        [product.slug, id, JSON.stringify(importActor)]);
    }
  });
}

function localQuery(connection: Pick<PGlite, "query">): Query {
  return async <Row extends object>(text: string, parameters: Parameter[] = []) =>
    (await connection.query<Row>(text, parameters)).rows;
}

async function openDatabase(config: Configuration): Promise<Database> {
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
      await seed(database);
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
    await seed(database);
    return database;
  } catch (error) {
    await local.close();
    throw error;
  }
}

// Next dev may reload the module while requests still share one embedded DB.
// Retaining the client per directory avoids opening competing PGlite instances.
const cache = globalThis as typeof globalThis & { hsmCatalogueDatabases?: Map<string, Promise<Database>> };

export async function getCatalogueDatabase(): Promise<Database | null> {
  const config = configuration();
  if (!config) return null;
  const key = "url" in config ? `pg:${config.url}` : `local:${config.directory}`;
  const databases = cache.hsmCatalogueDatabases ??= new Map();
  let pending = databases.get(key);
  if (!pending) {
    pending = openDatabase(config).catch((error: unknown) => {
      databases.delete(key);
      throw error;
    });
    databases.set(key, pending);
  }
  return pending;
}
