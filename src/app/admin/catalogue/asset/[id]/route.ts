import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { readAsset } from '@/lib/catalogue/store';

export const runtime = 'nodejs';
export async function GET(_request: Request, {params}: {params:Promise<{id:string}>}) {
  const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
  if (!await getCatalogueActor()) return new Response(null,{status:404,headers});
  const {id} = await params;
  try {
    const asset = await readAsset(id,true);
    if (!asset) return new Response(null,{status:404,headers});
    return new Response(new Uint8Array(asset.bytes),{headers:{...headers,'Content-Type':asset.contentType}});
  } catch {
    return new Response(null,{status:503,headers});
  }
}
