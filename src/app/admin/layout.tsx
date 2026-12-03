import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { AdminDesk } from "@/components/admin-desk";
import { adminCookie, isAdminConfigured, isValidSession } from "@/lib/inquiries/admin-auth";

export const metadata: Metadata = {
  title: "Admin workbench",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Navigation only. Every protected page/action checks its own request.
  const signedIn = isAdminConfigured() && isValidSession((await cookies()).get(adminCookie.name)?.value);
  return <AntdRegistry><AdminDesk signedIn={signedIn}>{children}</AdminDesk></AntdRegistry>;
}
