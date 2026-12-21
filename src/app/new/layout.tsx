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
  const { theme } = await getPublishedChrome(await resolveNewFreshLocale());
  return {
    title: { absolute: theme.brandName + " | Precision Industrial Sensing & AI Predictive Maintenance" },
    description: theme.brandName + " — Industrial sensing, Ex ia wireless vibration monitoring and predictive maintenance.",
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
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
