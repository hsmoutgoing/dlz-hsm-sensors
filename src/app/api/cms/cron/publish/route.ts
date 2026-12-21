import { NextResponse } from 'next/server';
import { publishDue } from '@/lib/cms/publish-due';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  return publishDue({ id: 'cms-cron', label: '定时发布调度器', role: 'publisher', source: 'cron' });
}

export const GET = POST;
