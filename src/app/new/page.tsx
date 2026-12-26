import { notFound } from "next/navigation";
import {
  getPublishedHomeData,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { ContactCards } from "./components/contact-cards";
import { ContentHighlights } from "./components/content-highlights";
import { EnterpriseCustomersStrip } from "./components/customers-strip";
import { NewFreshHero } from "./components/hero";
import { IndustriesCarousel } from "./components/industries-carousel";
import { NewsGrid } from "./components/news-grid";
import { StoriesGrid } from "./components/stories-grid";
import { TechShowcase } from "./components/tech-showcase";
import { FeaturedProducts } from "./components/featured-products";

export const dynamic = "force-dynamic";

export default async function NewFreshPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const locale = await resolveNewFreshLocale(sp.lang);
  const data = await getPublishedHomeData(locale);
  if (!data) notFound();
  const hidden = new Set(data.hiddenBlocks ?? []);

  return (
    <>
      {!hidden.has("hero") && <NewFreshHero locale={locale} data={data.hero} />}
      <FeaturedProducts home={data} locale={locale} />
      {!hidden.has("industries") && (
        <IndustriesCarousel locale={locale} data={data.industries} />
      )}
      {!hidden.has("highlights") && (
        <ContentHighlights data={data.highlights} />
      )}
      {!hidden.has("stories") && <StoriesGrid data={data.stories} />}
      {!hidden.has("news") && <NewsGrid data={data.news} />}
      {!hidden.has("technology") && <TechShowcase locale={locale} data={data.technology} />}
      <EnterpriseCustomersStrip locale={locale} />
      {!hidden.has("contact") && <ContactCards data={data.contact} />}
    </>
  );
}
