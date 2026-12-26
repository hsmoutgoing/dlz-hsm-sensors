import { asLocale } from '@/lib/i18n/shared';
import { NextResponse } from "next/server";
import { searchPublished } from "@/lib/new-fresh/public-search";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = (params.get("q") ?? "").slice(0, 100);
  try {
    const results = await searchPublished(query, asLocale(params.get("lang")), 6);
    return NextResponse.json({ results }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: true }, { status: 503 });
  }
}
