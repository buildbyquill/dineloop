import { NextResponse, type NextRequest } from 'next/server';
import {
  DEVELOPMENT_SESSION_SECRET,
  SESSION_COOKIE,
  decodeMiddlewareSessionToken,
} from './lib/auth/session-token';
import { PASSWORD_CHANGE_PAGE, middlewareDecision } from './lib/auth/password-enforcement';

export async function middleware(request: NextRequest) {
  const configuredSecret = process.env.SESSION_SECRET ?? '';
  const secret =
    configuredSecret.length >= 16
      ? configuredSecret
      : process.env.NODE_ENV === 'production'
        ? ''
        : DEVELOPMENT_SESSION_SECRET;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const payload = token ? await decodeMiddlewareSessionToken(token, secret) : null;
  const pathname = request.nextUrl.pathname;
  const decision = middlewareDecision(payload, pathname);

  if (decision.kind === 'deny') {
    return NextResponse.json(
      { error: { code: 'PASSWORD_CHANGE_REQUIRED', message: 'Change your temporary password before continuing.' } },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  if (decision.kind === 'password-change') {
    return NextResponse.redirect(new URL(PASSWORD_CHANGE_PAGE, request.url));
  }
  if (decision.kind === 'next') return NextResponse.next();

  const login = new URL('/login', request.url);
  login.searchParams.set('next', `${pathname}${request.nextUrl.search}`);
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
  matcher: ['/admin/:path*', '/kitchen/:path*', '/setup/:path*', '/account/:path*', '/api/:path*'],
};
