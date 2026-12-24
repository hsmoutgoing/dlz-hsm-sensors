import type { MetadataRoute } from "next";
import { getPublication } from "@/lib/cms/publication";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publication = await getPublication("en");
  const pages = ["/new", "/new/products", "/new/industries", "/new/contact", "/new/media",
    "/new/where-to-buy", "/new/privacy", "/new/terms", ...Object.keys(publication.routes)];
  return pages.map(path => ({ url: new URL(path, site.url).href }));
}
