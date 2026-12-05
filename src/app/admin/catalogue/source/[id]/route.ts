import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { readCatalogueSource } from '@/lib/catalogue/store';

export const runtime = 'nodejs';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (!await getCatalogueActor()) return new Response(null, { status: 404, headers });
  try {
    const file = await readCatalogueSource((await params).id);
    if (!file) return new Response(null, { status: 404, headers });
    const filename = encodeURIComponent(file.name).replace(/['()*]/g, char => `%${char.charCodeAt(0).toString(16)}`);
    return new Response(new Uint8Array(file.bytes), { headers: {
      ...headers, 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${filename}`,
    } });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
