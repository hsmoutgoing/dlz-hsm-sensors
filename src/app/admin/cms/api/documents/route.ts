import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import {
  CmsStoreError,
  createCmsDocument,
  listCmsDocuments,
} from "@/lib/cms/store";
import type { CmsDocType } from "@/lib/cms/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CREATABLE_TYPES = new Set([
  "article",
  "industry",
  "area",
  "product_line",
  "partner",
]);

export async function GET(request: Request) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    const url = new URL(request.url);
    const docType = url.searchParams.get("docType") as CmsDocType | null;
    const includeArchived = url.searchParams.get("archived") === "true";
    const documents = await listCmsDocuments({
      docType: docType || undefined,
      includeArchived,
    });
    return NextResponse.json({ ok: true, documents });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Failed to list documents";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}

export async function POST(request: Request) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  let body: {
    docType?: string;
    payload?: Record<string, unknown>;
    note?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.payload) {
    return NextResponse.json({ ok: false, error: "Missing payload" }, { status: 400 });
  }
  const docType = body.docType || "article";
  if (!CREATABLE_TYPES.has(docType)) {
    return NextResponse.json(
      { ok: false, error: `Unsupported docType for creation: ${docType}` },
      { status: 400 },
    );
  }

  try {
    const document = await createCmsDocument({
      docType: docType as "article" | "industry" | "area" | "product_line" | "partner",
      actor,
      payload: body.payload,
      note: body.note,
    });
    return NextResponse.json({ ok: true, document }, { status: 201 });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Failed to create document";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
