import { DomainError } from '../domain/rules';

export const PASSWORD_CHANGE_PAGE = '/account/password';
export const PASSWORD_CHANGE_API = '/api/account/password';
export const LOGOUT_API = '/api/auth/logout';

interface PasswordChangeSession {
  mustChangePassword?: boolean;
}

function isPasswordChangeRequired(session: PasswordChangeSession | null | undefined): boolean {
  return session?.mustChangePassword === true;
}

function isStaffPage(pathname: string): boolean {
  return ['/admin', '/kitchen', '/setup', '/account'].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function isAllowedDuringPasswordChange(pathname: string): boolean {
  return [PASSWORD_CHANGE_API, LOGOUT_API, '/api/auth/session'].includes(pathname);
}

export function passwordChangeRequired(session: PasswordChangeSession | null | undefined): boolean {
  return isPasswordChangeRequired(session);
}

export function passwordChangeRedirect(
  pathname: string,
  session: PasswordChangeSession | null | undefined,
): string | null {
  if (!isPasswordChangeRequired(session) || pathname === PASSWORD_CHANGE_PAGE || !isStaffPage(pathname)) {
    return null;
  }
  return PASSWORD_CHANGE_PAGE;
}

export function assertApiAllowed(pathname: string, session: PasswordChangeSession | null | undefined): void {
  if (isPasswordChangeRequired(session) && !isAllowedDuringPasswordChange(pathname)) {
    throw new DomainError(
      'PASSWORD_CHANGE_REQUIRED',
      'Change your temporary password before continuing.',
      403,
    );
  }
}

export function middlewareDecision(
  session: PasswordChangeSession | null | undefined,
  pathname: string,
): { kind: 'next' | 'deny' | 'password-change' | 'login' } {
  if (pathname.startsWith('/api/')) {
    return isPasswordChangeRequired(session) && !isAllowedDuringPasswordChange(pathname)
      ? { kind: 'deny' }
      : { kind: 'next' };
  }

  if (!isStaffPage(pathname)) return { kind: 'next' };
  if (!session) return { kind: 'login' };
  if (passwordChangeRedirect(pathname, session)) return { kind: 'password-change' };
  return { kind: 'next' };
}
