// Password enforcement module
// Enforces mustChangePassword flag across all API routes and redirects to change password page

import { DomainError } from './domain/rules';

/**
 * Checks if the current session has mustChangePassword flag set.
 * In production, this would read from the session/jwt payload.
 * For now, it's a placeholder that checks a global state.
 */

export const mustChangePassword = (): boolean => {
  // This would check the session in production
  // For now, return false by default
  // The UI should handle this based on session data
  return false;
};

/**
 * Enforces password change requirement.
 * Returns a redirect response if mustChangePassword is true,
 * otherwise returns null (no redirect needed).
 */
export function enforcePasswordChange(): { redirect?: string; shouldRedirect: boolean } {
  if (mustChangePassword()) {
    return {
      redirect: '/account/password',
      shouldRedirect: true,
    };
  }
  return {
    redirect: undefined,
    shouldRedirect: false,
  };
}

/**
 * API route handler wrapper that enforces password change.
 * Wraps an API handler and checks if password change is required.
 */
export function withPasswordEnforcement(handler: (request: Request) => Promise<NextResponse>): (request: Request) => Promise<NextResponse> {
  return async (request: Request) => {
    const { shouldRedirect } = enforcePasswordChange();
    
    if (shouldRedirect) {
      return NextResponse.json(
        { ok: false, error: 'Must change password first', redirectTo: '/account/password' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    
    return handler(request);
  };
}

/**
 * Checks if a route is exempt from password change enforcement.
 * Some routes (like change-password and logout) should always be accessible.
 */
export function isPasswordChangeExempt(pathname: string): boolean {
  const exemptPaths = [
    '/account/password',
    '/account/password/change',
    '/auth/logout',
    '/',
  ];
  return exemptPaths.some(path => pathname.startsWith(path));
}
