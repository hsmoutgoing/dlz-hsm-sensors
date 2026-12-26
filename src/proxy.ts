import { NextResponse, type NextRequest } from 'next/server';
import { locales } from '@/lib/i18n/shared';

export function proxy(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get('lang')?.toLowerCase();
  const locale = locales.find(code => code === requested);
  if (!locale || request.cookies.get('hsm-locale')?.value === locale) return NextResponse.next();
  request.cookies.set('hsm-locale', locale);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set('hsm-locale', locale, {
    path: '/', maxAge: 31536000, httpOnly: true, sameSite: 'lax', secure: request.nextUrl.protocol === 'https:',
  });
  return response;
}

export const config = {
  matcher: [{ source: '/new/:path*', missing: [{ type: 'header', key: 'next-router-prefetch' }, { type: 'header', key: 'purpose', value: 'prefetch' }] }],
};
