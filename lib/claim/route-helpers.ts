import { NextResponse } from 'next/server';

export function claimClosedResponse(): NextResponse {
  return NextResponse.json(
    { error: { code: 'CLAIM_CLOSED', message: 'This café has already been claimed.' } },
    { status: 404, headers: { 'Cache-Control': 'no-store' } },
  );
}

export function claimClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip')?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  );
}
