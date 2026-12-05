import type { MetadataRoute } from "next";
import { notePath, selectionNotes } from "@/lib/blog";
import { categories } from "@/lib/categories";
import { getPublicProducts, productPath } from "@/lib/catalogue/published";
import { industries } from "@/lib/industries";
import { site } from "@/lib/site";

/**
 * Sitemap. Excludes /admin, /api and the two legal pages from priority
 * games — legal pages are still listed, just with a low priority, because
 * they need to be findable by a compliance reviewer.
 */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getPublicProducts("en");
  const base = site.url;
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/products`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/industries`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/custom`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/resources`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  const categoryPages: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${base}/products/${c.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const productPages: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${base}${productPath(p)}`,
    lastModified: p.modifiedAt ?? now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const industryPages: MetadataRoute.Sitemap = industries.map(({ id }) => ({
    url: `${base}/industries/${id}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const notePages: MetadataRoute.Sitemap = selectionNotes.map(note => ({
    url: `${base}${notePath(note)}`, lastModified: note.published,
  }));
  return [...staticPages, { url: `${base}/blog` }, ...notePages, ...categoryPages, ...productPages, ...industryPages];
}
