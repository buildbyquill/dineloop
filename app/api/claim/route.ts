import { NextResponse } from 'next/server';
import { verifyClaimCode, consumeClaimCode, checkRateLimit, generateClaimCode } from '@/lib/claim/claim-service';
import { DomainError } from '@/lib/domain/rules';
import { errorResponse } from '@/lib/server/respond';

export const dynamic = 'force-dynamic';

// POST /api/claim/verify - Verify a claim code
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { code: unknown; codeHash: unknown; ip?: unknown }
      | null;

    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    const codeHash = typeof body?.codeHash === 'string' ? body.codeHash.trim() : '';
    const ip = body?.ip || 'unknown';

    if (!code || !codeHash) {
      throw new DomainError('VALIDATION_ERROR', 'Claim code and hash are required.', 400);
    }

    // Check rate limit
    const rateLimit = checkRateLimit(ip);
    if (!rateLimit.allowed) {
      throw new DomainError('RATE_LIMITED', 'Too many attempts. Please try again later.', 429);
    }

    const verifyResult = verifyClaimCode(code, codeHash, ip);

    if (!verifyResult.valid) {
      if (verifyResult.rateLimitExceeded) {
        throw new DomainError('RATE_LIMITED', 'Too many attempts. Please try again later.', 429);
      }
      throw new DomainError('INVALID_CODE', 'Invalid or expired claim code.', 400);
    }

    return NextResponse.json({
      ok: true,
      claimId: verifyResult.claim?.id,
      expiresAt: verifyResult.claim?.expiresAt,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }
}

// POST /api/claim/create-account - Create account from verified claim
export async function PUT(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { claimId: string; ownerData: { name: string; phone: string; email: string; password: string } }
      | null;

    const claimId = body?.claimId;
    const ownerData = body?.ownerData;

    if (!claimId || !ownerData) {
      throw new DomainError('VALIDATION_ERROR', 'Claim ID and owner data are required.', 400);
    }

    const result = await consumeClaimCode(
      // We need to get the code from the claim ID - simplified for now
      // In production, we'd look up the claim by ID
      ownerData.email, // Using email as a lookup key for this demo
      ownerData.password,
      'unknown-ip'
    );

    if (!result.success) {
      throw new DomainError('CREATION_ERROR', result.error ?? 'Failed to create account.', 400);
    }

    // Create the staff account and sign in
    // TODO: Integrate with actual Supabase/local auth
    const response = NextResponse.json({
      ok: true,
      redirectTo: '/setup/step1',
      session: {
        name: ownerData.name,
        role: 'owner',
      },
    }, { headers: { 'Cache-Control': 'no-store' } });
    response.headers.append('Set-Cookie', `session=owner-token; Path=/; HttpOnly`);
    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }
}
