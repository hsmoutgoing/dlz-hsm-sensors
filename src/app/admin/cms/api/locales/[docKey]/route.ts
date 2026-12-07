import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import { extractTranslatableEntries, isValidOverlayLocale } from "@/lib/cms/locales";
import {
  CmsStoreError,
  getCmsDocument,
  listLocaleOverlays,
  upsertLocaleOverlay,
} from "@/lib/cms/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function decodeKey(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ docKey: string }> },
) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { docKey: rawKey } = await context.params;
  const docKey = decodeKey(rawKey);
  try {
    const [doc, overlays] = await Promise.all([
      getCmsDocument(docKey),
      listLocaleOverlays(docKey),
    ]);
    if (!doc) {
      return NextResponse.json({ ok: false, error: "Document not found" }, { status: 404 });
    }
    const blueprint =
      doc.published?.payload ?? doc.submitted?.payload ?? doc.draft?.payload ?? {};
    const entries = extractTranslatableEntries(blueprint);
    return NextResponse.json({ ok: true, docKey, entries, overlays });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed" },
      { status },
    );
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ docKey: string }> },
) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { docKey: rawKey } = await context.params;
  const docKey = decodeKey(rawKey);

  let body: {
    locale?: unknown;
    translatedFields?: Record<string, string>;
    status?: "machine_draft" | "draft" | "published";
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (!isValidOverlayLocale(body.locale)) {
    return NextResponse.json({ ok: false, error: "Invalid locale" }, { status: 400 });
  }
  const status =
    body.status === "published" || body.status === "machine_draft"
      ? body.status
      : "draft";

  try {
    const result = await upsertLocaleOverlay({
      docKey,
      locale: body.locale,
      translatedFields: body.translatedFields ?? {},
      status,
      actor,
    });
    for (const tag of result.revalidatedTags) {
      revalidateTag(tag, "max");
    }
    if (result.revalidatedTags.length > 0) {
      revalidatePath("/new", "layout");
    }
    return NextResponse.json({ ok: true, overlay: result.overlay });
  } catch (err) {
    const statusCode = err instanceof CmsStoreError ? err.status : 500;
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Save failed" },
      { status: statusCode },
    );
  }
}
