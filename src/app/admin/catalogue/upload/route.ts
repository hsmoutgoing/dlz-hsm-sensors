import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { CatalogueError, uploadCatalogueAsset } from '@/lib/catalogue/store';
import { CATALOGUE_MAX_IMAGE_BYTES } from '@/lib/catalogue/types';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  // Fetch uses a non-simple content type and a same-origin browser request.
  // No CORS response; enforce Origin independently of the session cookie.
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  let sameOrigin = false;
  try { sameOrigin = !!origin && new URL(origin).host === host && new URL(origin).origin === origin; } catch { /* missing or malformed origin */ }
  if (!sameOrigin) return Response.json({error:'图片只允许从本站后台上传。'},{status:403});
  const actor = await getCatalogueActor();
  if (!actor) return Response.json({error:'请先登录产品目录后台再上传图片。'},{status:403});
  const contentType = request.headers.get('content-type') ?? '';
  if (!['image/jpeg','image/png','image/webp'].includes(contentType)) return Response.json({error:'仅支持 JPG、PNG、WebP。'},{status:415});
  const tooLarge = () => Response.json({error:'文件超过 2 MB，请缩小后重新上传。'},{status:413});
  if (Number(request.headers.get('content-length')) > CATALOGUE_MAX_IMAGE_BYTES) return tooLarge();
  if (!request.body) return Response.json({error:'没有收到图片。'},{status:400});
  try {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = []; let length = 0;
    for (;;) {
      const {value,done} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length>CATALOGUE_MAX_IMAGE_BYTES) { await reader.cancel(); return tooLarge(); }
      chunks.push(value);
    }
    const sku = new URL(request.url).searchParams.get('sku');
    if (!sku) return Response.json({ error: '请先打开需要上传主图的产品。' }, { status: 400 });
    const uploaded = await uploadCatalogueAsset(actor, { bytes: Buffer.concat(chunks,length), contentType }, sku);
    return Response.json(uploaded,{status:201,headers:{'Cache-Control':'no-store'}});
  } catch (error) {
    if (error instanceof CatalogueError) return Response.json({error:error.status === 400 ? '无法读取图片。请选择有效的 JPG、PNG 或 WebP。' : '无法上传，请检查权限和文件后重试。'},{status:error.status});
    return Response.json({error:'暂时无法存储图片，请稍后重试。'},{status:503});
  }
}
