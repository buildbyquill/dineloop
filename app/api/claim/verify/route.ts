import { NextResponse } from 'next/server';
import { claimRoutesAvailable, verifyClaimCode } from '@/lib/claim/service';
import { claimClientIp, claimClosedResponse } from '@/lib/claim/route-helpers';
import { errorResponse } from '@/lib/server/respond';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    if (!(await claimRoutesAvailable())) return claimClosedResponse();
    const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
    const result = await verifyClaimCode(body?.code, claimClientIp(request));
    return NextResponse.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }
}

export async function GET() {
  return (await claimRoutesAvailable())
    ? NextResponse.json(
        { ok: false, message: 'Use POST with a claim code.' },
        { status: 405, headers: { 'Cache-Control': 'no-store', Allow: 'POST' } },
      )
    : claimClosedResponse();
}
