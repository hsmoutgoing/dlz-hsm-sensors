"use server";

import { revalidatePath } from "next/cache";
import { getCatalogueActor } from "@/lib/catalogue-access/session";
import { getInquiryStore, type InquiryStatus } from "@/lib/inquiries/store";

export async function saveInquiryStatus(id: string, status: InquiryStatus) {
  if ((await getCatalogueActor())?.role !== "publisher") return "unauthorized";
  if (typeof id !== "string" || id.length < 8 || id.length > 80 || !["new", "replied", "quoted", "closed", "spam"].includes(status)) return "invalid";
  try {
    await getInquiryStore().setStatus(id, status);
  } catch {
    return "failed";
  }
  revalidatePath("/admin/inquiries");
  return "saved";
}
