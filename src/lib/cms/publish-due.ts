import 'server-only';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { publishDueScheduledDocuments } from './store';
import type { CmsActor } from './types';

export async function publishDue(actor: CmsActor | null) {
  if (actor?.role !== 'publisher') {
    return NextResponse.json({ ok: false, error: '仅管理员可发布。' }, { status: actor ? 403 : 401 });
  }
  const result = await publishDueScheduledDocuments(actor);
  for (const tag of result.revalidatedTags) {
    revalidateTag(tag, "max");
  }
  for (const p of result.paths) {
    revalidatePath(p);
  }
  if (result.publishedDocKeys.length > 0) {
    revalidatePath("/new", "layout");
  }
  return NextResponse.json({
    ok: true,
    publishedCount: result.publishedDocKeys.length,
    publishedDocKeys: result.publishedDocKeys,
  });
}
