import { getPublicProducts, publicCategoryCounts } from '@/lib/catalogue/published';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    return Response.json(publicCategoryCounts(await getPublicProducts('en')), { headers });
  } catch (error) {
    console.error('Could not read public catalogue counts', error);
    return new Response(null, { status: 503, headers });
  }
}
