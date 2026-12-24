import { translate } from '@/lib/new-fresh/translate';
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product-detail/detail";
import { getCategory } from "@/lib/categories";
import { getPublicProducts } from "@/lib/catalogue/published";
import { resolveNewFreshLocale } from "@/lib/cms/loader";
import { getPublication } from "@/lib/cms/publication";
import { publicDownloads } from "@/lib/cms/documents";
import { confirmedSeriesLinks } from "@/lib/cms/series-links";
import { getI18n } from "@/lib/i18n/server";
import type { CmsProductLinePayload, CmsIndustryPayload } from "@/lib/cms/types";
import styles from "../../../../new-fresh.module.css";

export const dynamic = "force-dynamic";

type ModelProps = {
  params: Promise<{ category: string; slug: string }>;
  searchParams: Promise<{ lang?: string }>;
};

export async function generateMetadata({ params, searchParams }: ModelProps): Promise<Metadata> {
  const [{ category, slug }, { lang }] = await Promise.all([params, searchParams]);
  const locale = await resolveNewFreshLocale(typeof lang === "string" ? lang : undefined);
  const product = (await getPublicProducts(locale)).find(item => item.category === category && item.slug === slug);
  if (!product) return {};
  const { t } = await getI18n(locale);
  return { title: product.model + " · " + t(product.name), description: t(product.summary) };
}

export default async function ModelPage({ params, searchParams }: ModelProps) {
  const [{ category: categorySlug, slug }, { lang }] = await Promise.all([params, searchParams]);
  const locale = await resolveNewFreshLocale(typeof lang === "string" ? lang : undefined);
  const category = getCategory(categorySlug);
  if (!category) notFound();
  const products = await getPublicProducts(locale);
  const product = products.find(item => item.slug === slug && item.category === categorySlug);
  if (!product) notFound();
  const publication = await getPublication(locale);
  const series = publication.list<CmsProductLinePayload>("product_line:").filter(item => confirmedSeriesLinks(item.slug, item.linkedCatalogueSkus, item.catalogueLinksConfirmed).includes(slug));
  const industries = publication.list<CmsIndustryPayload>("industry:").filter(item => item.linkedCatalogueSkus?.includes(slug));
  const downloads = await publicDownloads(series.flatMap(item => item.downloads ?? []));
  const files = [...new Map(downloads.map(file => [file.href, file])).values()];
  return <>
    <ProductDetail product={product} category={category} locale={locale} newSite related={products.filter(item => item.category === categorySlug && item.slug !== slug).slice(0, 4)} />
    {(series.length > 0 || industries.length > 0 || files.length > 0) && <section className={styles.container} style={{ paddingBlock: "32px 48px" }}>
      <h2>{locale === "zh" ? "系列、应用与资料" : translate(locale, "Series, applications and resources")}</h2>
      <ul>
        {series.map(item => <li key={item.slug}><Link href={`/new/products/${item.slug}`}>{item.shortTitle}</Link></li>)}
        {industries.map(item => <li key={item.slug}><Link href={`/new/industries/${item.slug}`}>{item.name}</Link></li>)}
        {files.map(file => <li key={file.href}><a href={file.href} download>{file.title} · {file.size}</a></li>)}
      </ul>
    </section>}
  </>;
}
