import { readAsset } from '@/lib/catalogue/store';

export const runtime = 'nodejs';
export async function GET(_request: Request, {params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  try {
    const asset = await readAsset(id);
    if (!asset) return new Response(null,{status:404,headers});
    return new Response(new Uint8Array(asset.bytes),{headers:{...headers,'Content-Type':asset.contentType}});
  } catch {
    return new Response(null,{status:503,headers});
  }
}
