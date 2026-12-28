import 'server-only';
import { retiredDocuments } from './retired-series';
import { getR2Object } from './cloudflare-r2';
import { getCmsDatabase } from './database';
import type { CmsAsset } from './types';

export function validPdf(body: Buffer) {
  return body.subarray(0, 5).toString() === '%PDF-' && body.subarray(-1024).includes('%%EOF');
}

export async function hasPublishedReference(id: string) {
  const db = await getCmsDatabase();
  if (!db) return false;
  const rows = await db.query(
    `SELECT 1 FROM cms_p0.documents d
     JOIN cms_p0.revisions r ON r.doc_key = d.doc_key AND r.id = d.published_id
     WHERE d.listed AND NOT d.archived AND (d.doc_type = 'product_line' OR d.doc_key LIKE 'article:press:%')
       AND d.doc_key NOT IN (SELECT jsonb_array_elements_text($2::jsonb))
       AND r.payload->'downloads' @> jsonb_build_array(jsonb_build_object('assetId', $1::text)) LIMIT 1`,
    [id, JSON.stringify([...retiredDocuments])],
  );
  return rows.length > 0;
}

export async function publicDownloads<Item extends { assetId?: string; size: string }>(items: readonly Item[]) {
  const ids = [...new Set(items.map(item => item.assetId).filter(Boolean))];
  if (!ids.length) return [];
  const db = await getCmsDatabase();
  if (!db) return [];
  const rows = await db.query<{ id: string; bytes: number; object_key: string; created_at: string | Date }>(
    `SELECT id, bytes, object_key, created_at FROM cms_p0.assets
     WHERE kind = 'document' AND visibility = 'public' AND content_type = 'application/pdf'
       AND id::text IN (SELECT jsonb_array_elements_text(($1::text)::jsonb))`,
    [JSON.stringify(ids)],
  );
  const files = new Map<string, { size: string; date: string }>();
  await Promise.all(rows.map(async row => {
    const header = await getR2Object(row.object_key, 'bytes=0-4').catch(() => null);
    if (header?.body.subarray(0, 5).toString() !== '%PDF-') return;
    const bytes = header.contentRange ? Number(header.contentRange.split('/')[1]) : header.body.length;
    if (bytes !== row.bytes) return;
    const size = bytes < 1024 ? bytes + ' B' : bytes < 1048576 ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB';
    files.set(row.id, { size, date: new Date(row.created_at).toISOString().slice(0, 10) });
  }));
  return items.flatMap(item => {
    const file = item.assetId && files.get(item.assetId);
    return file ? [{ ...item, ...file, format: 'PDF' as const, href: '/api/cms/media/' + item.assetId }] : [];
  });
}

export async function servePdf(asset: CmsAsset, request: Request, preview = false) {
  const file = await getR2Object(asset.objectKey, request.headers.get('range')).catch(() => null);
  if (!file) return new Response(null, { status: 404 });
  const filename = encodeURIComponent(asset.filename.replaceAll('/', '_').replaceAll('\\', '_')).replaceAll("'", '%27');
  return new Response(new Uint8Array(file.body), {
    status: file.status,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': (preview ? 'inline' : 'attachment') + "; filename*=UTF-8''" + filename,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Length': String(file.body.length),
      'Accept-Ranges': 'bytes',
      ...(file.contentRange ? { 'Content-Range': file.contentRange } : {}),
    },
  });
}
