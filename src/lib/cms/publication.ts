import "server-only";
import { localizeContent } from '@/lib/new-fresh/content-translations';
import { i18nForLocale } from '@/lib/i18n/server';
import { cache } from "react";
import { getPublicProducts } from "@/lib/catalogue/published";
import { newModelPath } from "@/lib/new-fresh/product-path";
import { buildInitialSeedDocuments, getCmsDatabase, getCmsDatabaseMode } from "./database";
import { applyLocaleOverlay } from "./locales";
import { brandLabel, defaultContact, normalizeContact } from "./site-settings";
import type { CmsSiteLocale, CmsThemePayload } from "./types";

type Payload = Record<string, unknown>;
type Published = { doc_key: string; payload: Payload; translated_fields: Payload | null };

async function publishedRows(locale: CmsSiteLocale): Promise<Published[]> {
  const db = await getCmsDatabase();
  if (!db) {
    if (getCmsDatabaseMode() !== "disabled") throw new Error("官网内容数据库暂时不可用");
    return buildInitialSeedDocuments().map(doc => ({ doc_key: doc.docKey, payload: doc.payload, translated_fields: null }));
  }
  return db.query<Published>(
    `SELECT d.doc_key, r.payload, lo.translated_fields
     FROM cms_p0.documents d
     JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
     LEFT JOIN cms_p0.locale_overlays lo ON lo.doc_key = d.doc_key AND lo.locale = $1 AND lo.status = 'published'
     WHERE d.listed AND NOT d.archived
     ORDER BY COALESCE(d.featured_rank, 999), d.updated_at DESC, d.slug`,
    [locale],
  );
}

const sections: Record<string, string> = {
  product_line: "products", area: "areas", industry: "industries", "article:press": "news", "article:story": "stories",
};

export const getPublication = cache(async (locale: CmsSiteLocale) => {
  const [rows, products] = await Promise.all([publishedRows(locale), getPublicProducts(locale)]);
  const documents = new Map<string, Payload>();
  for (const row of rows) {
    const payload = typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload;
    const overlay = typeof row.translated_fields === "string" ? JSON.parse(row.translated_fields) : row.translated_fields;
    documents.set(row.doc_key, applyLocaleOverlay(localizeContent(payload, locale), overlay));
  }
  const theme = documents.get("chrome:theme") as unknown as CmsThemePayload | undefined;
  const contact = normalizeContact(theme?.contactSettings ?? defaultContact);
  const brand = brandLabel(theme?.brandName ?? "HSM Sensors");
  const routes: Record<string, string> = {};
  for (const product of products) routes[newModelPath(product)] = product.model + " · " + i18nForLocale(locale).t(product.name);
  for (const [key, payload] of documents) {
    const index = key.lastIndexOf(":");
    const section = sections[key.slice(0, index)];
    if (section) routes["/new/" + section + "/" + key.slice(index + 1)] = String(payload.shortTitle ?? payload.name ?? payload.title);
  }
  const industryCount = Object.keys(routes).filter(path => path.startsWith("/new/industries/")).length;
  if (documents.has("page:campaign:engineered-to-outrun")) routes["/new/engineered-to-outrun"] = brand;
  function visible(href: string) {
    const path = href.split(/[?#]/)[0].replace(/\/$/, "");
    return !/^\/new\/(?:(?:news|stories|areas|industries|products)\/|engineered-to-outrun$)/.test(path) || Object.hasOwn(routes, path);
  }
  function displayText(text: string) {
    return text
      .replaceAll("All 18 Industries", "All " + industryCount + " Industries")
      .replace(/\bHSM Sensors?\b(?! Technology)/g, () => brand)
      .replace(/\bHSM SENSORS?\b/g, () => brand.toUpperCase())
      .replaceAll("HSM Sensors Technology (Xiamen) Co., Ltd.", () => contact.legalName)
      .replace(/\b66(?=-SKU| (?:SKUs?\b|precision process|process (?:measurement|instruments|sensors)|proven industrial|interactive HSM)|\s*款)/gi, String(products.length))
      .replaceAll(defaultContact.primaryPhone, () => contact.primaryPhone)
      .replaceAll(defaultContact.secondaryPhone, () => contact.secondaryPhone)
      .replaceAll(defaultContact.email, () => contact.email)
      .replaceAll(defaultContact.primaryName, () => contact.primaryName)
      .replaceAll(defaultContact.secondaryName, () => contact.secondaryName)
      .replace(/(?:Unit 502, No\. 586|No\. 582) Hengtian Road, Jimei District, Xiamen(?:, Fujian(?: 361000)?, China)?/g, () => contact.addressEn)
      .replace(/珩田路586号(?:502单元)?/g, '珩田路582号');
  }
  function render(value: unknown, field = ""): unknown {
    if (typeof value === "string") {
      if (field === "href" && (value === "/privacy" || value === "/terms")) return "/new" + value;
      if (field === "ctaHref" && !visible(value)) return "";
      if (field === "productLine" || field === "assetId" || field === "id" || field === "slug" || /^(?:https?:|\/|#)/.test(value)) return value;
      return displayText(value);
    }
    if (field === "downloads") return value;
    if (Array.isArray(value)) {
      return value.filter(item => {
        const href = item?.href ?? item?.cta?.href ?? item?.ctaHref;
        return typeof href !== "string" || visible(href);
      }).map(item => render(item));
    }
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, render(item, key)]));
  }
  function get<T>(key: string): T | null {
    const value = documents.get(key);
    if (!value) return null;
    return (key === "chrome:theme" ? value : render(value)) as T;
  }
  function list<T>(prefix: string): T[] {
    return [...documents.keys()].filter(key => key.startsWith(prefix)).map(key => get<T>(key)!);
  }
  return { get, list, visible, routes, contact, brand };
});
