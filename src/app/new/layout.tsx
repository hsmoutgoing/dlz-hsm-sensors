import { translate } from "@/lib/new-fresh/translate";
import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import {
  getPublishedChrome,
  resolveNewFreshLocale,
  themeToCssVars,
} from "@/lib/cms/loader";
import { PersistentNewFreshChrome } from "./components/persistent-shell";

const monaSans = localFont({
  src: "../fonts/mona-sans.woff2",
  weight: "300 700",
  style: "normal",
  display: "swap",
  variable: "--font-nf-mona",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveNewFreshLocale();
  const { theme } = await getPublishedChrome(locale);
  return {
    title: { absolute: theme.brandName + " | " + translate(locale, "Precision Industrial Sensing & AI Predictive Maintenance") },
    description: theme.brandName + " — " + translate(locale, "Industrial sensing, Ex ia wireless vibration monitoring and predictive maintenance."),
  };
}

export const dynamic = "force-dynamic";

export default async function NewFreshLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await resolveNewFreshLocale();
  const { theme, header, footer, routes } = await getPublishedChrome(locale);

  return (
    <div className={monaSans.variable}>
      <PersistentNewFreshChrome
        routes={routes}
        headerData={header}
        footerData={footer}
        themeVars={themeToCssVars(theme)}
        locale={locale}
      >
        {children}
      </PersistentNewFreshChrome>
    </div>
  );
}
