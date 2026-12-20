// Claim service for café setup flow
// Handles code verification, rate limiting, and account creation

import { generateTemporaryPassword } from './passwords';
import path from 'node:path';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const CLAIM_STORE_DIR = process.env.TF_CLAIM_STORE_DIR || path.join(process.cwd(), 'data', 'claims');
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

interface ClaimCode {
  id: string;
  code: string;
  codeHash: string;
  restaurantId: string;
  expiresAt: Date;
  usedAt: Date | null;
  attempts: number;
  createdAt: Date;
}

// In-memory store for development; in production this would be Supabase
const memoryStore = new Map<string, ClaimCode>();

function ensureStoreDir(): void {
  if (!existsSync(CLAIM_STORE_DIR)) {
    mkdirSync(CLAIM_STORE_DIR, { recursive: true });
  }
}

function loadStore(): ClaimCode[] {
  ensureStoreDir();
  const filePath = path.join(CLAIM_STORE_DIR, 'store.json');
  if (!existsSync(filePath)) {
    return [];
  }
  const data = readFileSync(filePath, 'utf8');
  return JSON.parse(data);
}

function saveStore(store: ClaimCode[]): void {
  ensureStoreDir();
  writeFileSync(path.join(CLAIM_STORE_DIR, 'store.json'), JSON.stringify(store, null, 2), 'utf8');
}

// Generate a claim code (used by script/new-cafe.mjs)
export function generateClaimCode(restaurantId: string): { code: string; codeHash: string; id: string } {
  const id = require('crypto').randomUUID();
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  const codeHash = require('crypto').createHash('sha256').update(code).digest('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  
  const claim: ClaimCode = {
    id,
    code,
    codeHash,
    restaurantId,
    expiresAt,
    usedAt: null,
    attempts: 0,
    createdAt: new Date(),
  };

  const store = loadStore();
  store.push(claim);
  saveStore(store);

  return { code, codeHash, id };
}

// Verify a claim code
export function verifyClaimCode(code: string, codeHash: string, ip: string): { valid: boolean; claim?: ClaimCode | null; rateLimitExceeded: boolean } {
  const store = loadStore();
  const now = new Date();
  
  // Find the claim
  const claim = store.find(c => c.code === code && !c.usedAt && c.expiresAt > now);
  
  if (!claim) {
    return { valid: false, claim: null, rateLimitExceeded: false };
  }

  // Check rate limit per IP
  // In production, this would use Redis or similar; for now we just track attempts
  claim.attempts += 1;
  
  if (claim.attempts >= MAX_ATTEMPTS) {
    // Mark as locked after too many attempts
    saveStore(store);
    return { valid: false, claim: null, rateLimitExceeded: true };
  }

  saveStore(store);

  // Verify hash
  const actualHash = require('crypto').createHash('sha256').update(code).digest('hex');
  if (actualHash !== codeHash) {
    return { valid: false, claim: null, rateLimitExceeded: false };
  }

  return { valid: true, claim, rateLimitExceeded: false };
}

// Consume a claim code (creates the owner account)
export async function consumeClaimCode(
  claimCode: string,
  codeHash: string,
  ownerData: { name: string; phone: string; email: string; password: string },
  ip: string
): Promise<{ success: boolean; error?: string; accountId?: string }> {
  const result = verifyClaimCode(claimCode, codeHash, ip);
  
  if (!result.valid) {
    if (result.rateLimitExceeded) {
      return { success: false, error: 'Too many attempts. Please try again later.' };
    }
    return { success: false, error: 'Invalid or expired claim code.' };
  }

  const claim = result.claim!;
  
  // Check if code already consumed (race condition guard)
  if (claim.usedAt) {
    return { success: false, error: 'This claim code has already been used.' };
  }

  // TODO: In production, create Supabase Auth user, staff record, etc.
  // For now, just mark as used and return success
  // The actual account creation will be handled by the API route
  
  // Update claim as used
  const store = loadStore();
  const idx = store.findIndex(c => c.id === claim.id);
  if (idx >= 0) {
    store[idx].usedAt = new Date();
    saveStore(store);
  }

  // Placeholder: account creation will be handled by the /api/auth/signup endpoint
  // which will also consume the claim code
  
  return { 
    success: true, 
    error: null, 
    accountId: claim.id 
  };
}

// Rate limit check for IP
export function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  // Simple in-memory rate limit; production would use Redis
  const now = Date.now();
  // This is a simplified version - full implementation would track per-IP in store
  return { allowed: true, remaining: MAX_ATTEMPTS };
}

export { CLAIM_STORE_DIR };
