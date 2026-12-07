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

export const metadata: Metadata = {
  title: "HSM Sensors | Precision Industrial Sensing & AI Predictive Maintenance",
  description:
    "HSM Sensors Technology (Xiamen) Co., Ltd. — Ex ia wireless vibration-temperature sensors, HSM IEM-Cloud AI predictive maintenance, and 66 process measurement instruments.",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function NewFreshLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await resolveNewFreshLocale();
  const { theme, header, footer } = await getPublishedChrome(locale);

  return (
    <div className={monaSans.variable}>
      <PersistentNewFreshChrome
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
