import { NextResponse } from "next/server";
import {
  aiGeneratePressDraft,
  aiPolishCopy,
  aiTranslateEntries,
  getCmsAiStatus,
} from "@/lib/cms/ai-assistant";
import { getCmsActor } from "@/lib/cms/auth";
import { extractTranslatableEntries, isValidOverlayLocale } from "@/lib/cms/locales";
import { CmsStoreError, getCmsDocument } from "@/lib/cms/store";
import type { CmsArticlePayload } from "@/lib/cms/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: true, ai: getCmsAiStatus() });
}

export async function POST(request: Request) {
  const actor = await getCmsActor();
  if (!actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body:
    | { action: "translate-doc"; docKey: string; locale: string }
    | { action: "polish-copy"; text: string; maxChars?: number; tone?: string }
    | {
        action: "generate-press";
        brief: string;
        channel?: CmsArticlePayload["channel"];
      };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  try {
    if (body.action === "translate-doc") {
      if (!isValidOverlayLocale(body.locale)) {
        return NextResponse.json({ ok: false, error: "Invalid locale" }, { status: 400 });
      }
      const doc = await getCmsDocument(body.docKey);
      if (!doc) {
        return NextResponse.json({ ok: false, error: "Document not found" }, { status: 404 });
      }
      const blueprint =
        doc.published?.payload ?? doc.submitted?.payload ?? doc.draft?.payload ?? {};
      const entries = extractTranslatableEntries(blueprint);
      const result = await aiTranslateEntries({ entries, locale: body.locale });
      return NextResponse.json({
        ok: true,
        provider: result.provider,
        translatedCount: Object.keys(result.translations).length,
        totalEntries: entries.length,
        translations: result.translations,
      });
    }

    if (body.action === "polish-copy") {
      if (!body.text?.trim()) {
        return NextResponse.json({ ok: false, error: "Missing text" }, { status: 400 });
      }
      const result = await aiPolishCopy({
        text: body.text,
        maxChars: Math.min(Math.max(body.maxChars ?? 60, 16), 500),
        tone: body.tone,
      });
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.action === "generate-press") {
      if (!body.brief?.trim()) {
        return NextResponse.json({ ok: false, error: "请先输入原始素材或产品发布要点" }, { status: 400 });
      }
      const result = await aiGeneratePressDraft({
        brief: body.brief,
        channel: body.channel ?? "press_group",
      });
      return NextResponse.json({ ok: true, ...result });
    }

    return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
  } catch (err) {
    const status = err instanceof CmsStoreError ? err.status : 500;
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "AI request failed" },
      { status },
    );
  }
}
