import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getCmsActor } from "@/lib/cms/auth";
import { diffCmsPayloads } from "@/lib/cms/diff";
import {
  CmsStoreError,
  affectedTagsAndPaths,
  executeCmsCommand,
  getCmsDocument,
} from "@/lib/cms/store";
import type { CmsCommand } from "@/lib/cms/types";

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
    const document = await getCmsDocument(docKey);
    if (!document) {
      return NextResponse.json({ ok: false, error: "Document not found" }, { status: 404 });
    }
    const working = document.submitted ?? document.draft;
    const diff =
      working && document.published
        ? diffCmsPayloads(document.published.payload, working.payload)
        : [];
    return NextResponse.json({ ok: true, document, diff });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Failed to load document";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ docKey: string }> },
) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { docKey: rawKey } = await context.params;
  const docKey = decodeKey(rawKey);

  let command: CmsCommand;
  try {
    command = (await request.json()) as CmsCommand;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const result = await executeCmsCommand({ docKey, actor, command });
    if (result.revalidatedTags.length > 0) {
      for (const tag of result.revalidatedTags) {
        revalidateTag(tag, "max");
      }
      const { paths } = affectedTagsAndPaths(
        result.document.docType,
        result.document.slug,
        result.document.docKey,
      );
      for (const p of paths) {
        revalidatePath(p);
      }
      revalidatePath("/new", "layout");
    }

    const working = result.document.submitted ?? result.document.draft;
    const diff =
      working && result.document.published
        ? diffCmsPayloads(result.document.published.payload, working.payload)
        : [];

    return NextResponse.json({
      ok: true,
      document: result.document,
      diff,
      revalidatedTags: result.revalidatedTags,
      cloudflarePurge: result.cloudflarePurge,
    });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Command failed";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
