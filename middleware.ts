import { NextResponse, type NextRequest } from 'next/server';
import { DEVELOPMENT_SESSION_SECRET, SESSION_COOKIE, verifyMiddlewareSessionToken } from './lib/auth/session-token';

export async function middleware(request: NextRequest) {
  const configuredSecret = process.env.SESSION_SECRET ?? '';
  const secret =
    configuredSecret.length >= 16
      ? configuredSecret
      : process.env.NODE_ENV === 'production'
        ? ''
        : DEVELOPMENT_SESSION_SECRET;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token && (await verifyMiddlewareSessionToken(token, secret))) return NextResponse.next();

  const login = new URL('/login', request.url);
  login.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  const response = NextResponse.redirect(login);
  response.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/kitchen/:path*', '/setup/:path*'],
};
