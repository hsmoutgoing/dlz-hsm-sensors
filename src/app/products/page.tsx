import { localizeMetadata } from "@/lib/i18n/metadata";
import { getI18n } from "@/lib/i18n/server";
import { getPublicProducts, isPublicProductImage, publicCardImage, publicCategoryCounts } from "@/lib/catalogue/published";
import type { Metadata } from "next";
import { PageHero, QuoteCta } from "@/components/page-hero";
import { ProductExplorer } from "@/components/product-explorer";
import { categories, getCategory } from "@/lib/categories";
import { site } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
 const [{ t, locale }, products] = await Promise.all([getI18n(), getPublicProducts()]);
 const metadata: Metadata = {
  title: "Product Catalogue — Flow, Level, Pressure, Temperature Sensors",
  description: t("All {count} industrial sensor models from HSM Sensors: flow switches, level transmitters, pressure transmitters, RTD probes, ultrasonic sensors, laser methane detectors and wireless IoT instruments. Filter by model, output or material.", { count: products.length }),
  alternates: { canonical: "/products" },
};
 return localizeMetadata(metadata, t, locale);
}

export default async function ProductsIndexPage() {
  const [{ t: tx }, products] = await Promise.all([getI18n(), getPublicProducts()]);
  const counts = publicCategoryCounts(products);

  const items = products.map((p) => {
    const category = getCategory(p.category);
    return {
      slug: p.slug,
      model: p.model,
      name: p.name,
      variant: p.variant,
      category: p.category,
      categoryName: category?.name ?? "",
      categoryShort: category?.shortName ?? "",
      summary: p.summary,
      image: publicCardImage(p),
      imageAlt: p.imageAlt,
      haystack: p.specs
        .flatMap((g) => [g.title, tx(g.title), ...g.rows.map((r) => `${r.label} ${r.value} ${tx(r.label)} ${tx(r.value)}`)])
        .join(" ")
        .toLowerCase(),
    };
  });

  const explorerCategories = categories.map((c) => ({
    slug: c.slug,
    name: c.name,
    shortName: c.shortName,
    count: counts[c.slug] ?? 0,
  }));

  return (
    <>
      <PageHero
        eyebrow={`${products.length} ${tx("models")} · ${categories.length} ${tx("measurement families")}`}
        title="The full catalogue"
        image={isPublicProductImage(products, "/images/products/hsm20-thermal-flow-switch-dual.jpg")
          ? { src: "/images/reference-style/feature-flow.webp" }
          : undefined}
        lede={tx("Every instrument is assembled, calibrated and pressure-tested in our own facility in Jimei District, Xiamen. Filter by model code, measured quantity, wetted material or output signal — then send the process conditions for a price and a lead time.")}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Products" }]}
        actions={[
          { label: "Browse the catalogue", href: "#catalogue", primary: true },
          { label: "Request a quote", href: "/contact?intent=quote#enquiry" },
        ]}
      />

      <section id="catalogue" tabIndex={-1} className="scroll-mt-24 mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <ProductExplorer items={items} categories={explorerCategories} />
      </section>

      {/* Selection help */}
      <section className="border-t border-ink-200 bg-ink-50">
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-3">
            <div>
              <p className="eyebrow">{tx("How to choose")} </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-ink-900">
                {tx("Three questions decide most specifications")} </h2>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink-600">
                {tx("If you can answer these, the model list narrows to two or three candidates — and we will confirm which one we would ship for the duty.")} </p>
            </div>
            <ol className="lg:col-span-2 grid gap-px overflow-hidden rounded-lg border border-ink-200 bg-ink-200 sm:grid-cols-3">
              {[
                {
                  n: "01",
                  t: "What are you measuring?",
                  b: "Point level or continuous, differential or gauge pressure, flow presence or flow rate. The quantity picks the family.",
                },
                {
                  n: "02",
                  t: "What conditions?",
                  b: "Medium, temperature, pressure and whether the area is classified. These set the wetted material and the housing.",
                },
                {
                  n: "03",
                  t: "What does the panel accept?",
                  b: "Relay, 4–20 mA, 0–10 V or RS485. If there is no PLC, the controller models switch the load themselves.",
                },
              ].map((s) => (
                <li key={s.n} className="bg-white p-6">
                  <span className="font-mono text-[11px] text-brand-500 tnum">{tx(s.n)}</span>
                  <h3 className="mt-2 text-[14.5px] font-semibold tracking-tight text-ink-900">
                    {tx(s.t)}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink-600">{tx(s.b)}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-ink-200 pt-8 text-[13px] text-ink-600">
            <span>
              {tx("Still unsure? Send the process conditions to")} {tx(" ")}
              <a
                href={`mailto:${site.contact.email}`}
                className="font-medium text-brand-600 hover:text-brand-700"
              >
                {site.contact.email}
              </a>
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
              {tx("Answered by the engineering team")} </span>
          </div>
        </div>
      </section>

      <QuoteCta />
    </>
  );
}
