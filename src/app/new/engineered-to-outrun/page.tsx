import { notFound } from "next/navigation";
import {
  getPublishedCampaignData,
  getPublishedHomeData,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { globalSubNavLinks } from "@/lib/new-fresh/subpages-data";
import { EnterpriseCustomersStrip } from "../components/customers-strip";
import { NewFreshShell } from "../components/page-shell";
import { StoriesGrid } from "../components/stories-grid";
import { OutrunExperience } from "./outrun-experience";

export const dynamic = "force-dynamic";

export default async function EngineeredToOutrunPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const locale = await resolveNewFreshLocale(sp.lang);
  const [campaign, homeData] = await Promise.all([
    getPublishedCampaignData(locale),
    getPublishedHomeData(locale),
  ]);
  if (!campaign) notFound();

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: "HSM Sensors",
        sectionHref: "/new",
        links: globalSubNavLinks.map((item) => ({
          ...item,
          active: item.label === "About us",
        })),
      }}
      breadcrumbs={[
        { label: "About HSM Sensors", href: "/new/engineered-to-outrun" },
        { label: "Engineered to Sense Ahead" },
      ]}
    >
      <OutrunExperience data={campaign} locale={locale}
        storyHref={homeData && !homeData.hiddenBlocks?.includes("stories") ? homeData.stories.featured.href : undefined} />
      <EnterpriseCustomersStrip locale={locale} />
      {homeData && !homeData.hiddenBlocks?.includes("stories") && <StoriesGrid data={homeData.stories} />}
    </NewFreshShell>
  );
}
