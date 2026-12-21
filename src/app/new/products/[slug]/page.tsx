import { notFound } from "next/navigation";
import {
  getPublishedProductLine,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { NewFreshShell } from "../../components/page-shell";
import { ProductLineView } from "./product-line-view";

export const dynamic = "force-dynamic";

export default async function ProductLineDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const locale = await resolveNewFreshLocale(sp.lang);
  const product = await getPublishedProductLine(slug, locale);
  if (!product) notFound();

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: product.areaName,
        sectionHref: product.areaHref,
        links: [
          {
            label: "Products",
            href: `/new/products/${product.slug}`,
            active: true,
          },
          { label: "Solutions", href: "/new/industries" },
          { label: "Services", href: "/new/where-to-buy" },
          { label: "Resources", href: "/new/media" },
        ],
        pageTitleBar: product.shortTitle,
      }}
      breadcrumbs={product.breadcrumbs}
    >
      <ProductLineView product={product} locale={locale} />
    </NewFreshShell>
  );
}
