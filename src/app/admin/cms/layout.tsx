import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

const monaSans = localFont({
  src: "../../fonts/mona-sans.woff2",
  weight: "200 900",
  display: "swap",
  variable: "--font-cms-sans",
});

export const metadata: Metadata = {
  title: "内容工作台",
  description: "HSM 官网可视化内容编排与多语言发布工作台",
};

export default function AdminCmsLayout({ children }: { children: ReactNode }) {
  return <div className={monaSans.variable}>{children}</div>;
}
