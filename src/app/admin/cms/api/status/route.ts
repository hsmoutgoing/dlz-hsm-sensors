import { NextResponse } from 'next/server';
import { getCmsActor } from '@/lib/cms/auth';
import { getCloudflareStackStatus } from '@/lib/cms/cloudflare-edge';
import { getCmsDatabaseMode } from '@/lib/cms/database';
import { getCmsDocument } from '@/lib/cms/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const actor = await getCmsActor();
  if (!actor) return NextResponse.json({ ok: false, error: '请先登录。' }, { status: 401 });
  const home = await getCmsDocument('page:home').catch(() => null);
  return NextResponse.json({
    ok: true,
    session: { actor },
    cloudflare: getCloudflareStackStatus(getCmsDatabaseMode(), Boolean(home)),
  });
}
