"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { adminCookie, isAdminConfigured, isValidSession } from "@/lib/inquiries/admin-auth";
import { getInquiryStore, type InquiryStatus } from "@/lib/inquiries/store";

export async function saveInquiryStatus(id: string, status: InquiryStatus) {
  if (!isAdminConfigured() || !isValidSession((await cookies()).get(adminCookie.name)?.value)) return "unauthorized";
  if (typeof id !== "string" || id.length < 8 || id.length > 80 || !["new", "replied", "quoted", "closed", "spam"].includes(status)) return "invalid";
  try {
    await getInquiryStore().setStatus(id, status);
  } catch {
    return "failed";
  }
  revalidatePath("/admin/inquiries");
  return "saved";
}
