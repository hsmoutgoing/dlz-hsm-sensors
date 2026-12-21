import {
  getPublishedPartners,
  getPublishedChrome,
  resolveNewFreshLocale,
} from "@/lib/cms/loader";
import { globalSubNavLinks } from "@/lib/new-fresh/subpages-data";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import { NewFreshShell } from "../components/page-shell";
import { ChannelPartnerLocator } from "./locator";

export const dynamic = "force-dynamic";

export default async function WhereToBuyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const locale = await resolveNewFreshLocale(sp.lang);
  const ui = getNewFreshUiDict(locale);
  const [partners, { theme }] = await Promise.all([getPublishedPartners(locale), getPublishedChrome(locale)]);

  return (
    <NewFreshShell
      subNav={{
        sectionTitle: ui.brandShort,
        sectionHref: "/new",
        links: globalSubNavLinks.map((item) => ({
          ...item,
          active: item.label === "Service Network",
        })),
      }}
      breadcrumbs={[
        { label: ui.home, href: "/new" },
        { label: ui.whereToBuy },
      ]}
    >
      <ChannelPartnerLocator logo={theme.logoSrc} partners={partners} locale={locale} />
    </NewFreshShell>
  );
}
