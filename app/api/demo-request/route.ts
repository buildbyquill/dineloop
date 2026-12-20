import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getDemoRequestStoreMode, validateDemoRequest } from '@/lib/demo-requests';

export const dynamic = 'force-dynamic';

type StoredRequest = {
  id: string;
  createdAt: string;
  source: string;
  name: string;
  businessName: string;
  email: string;
  phone: string;
  businessType: string;
  message?: string;
};

async function readLocal(): Promise<StoredRequest[]> {
  const [{ promises: fs }, path] = await Promise.all([import('node:fs'), import('node:path')]);
  const storePath = path.join(process.cwd(), 'data', 'demo-requests.json');
  try {
    const raw = await fs.readFile(storePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredRequest[]) : [];
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return [];
    throw error;
  }
}

async function writeLocal(items: StoredRequest[]) {
  const [{ promises: fs }, path] = await Promise.all([import('node:fs'), import('node:path')]);
  const storePath = path.join(process.cwd(), 'data', 'demo-requests.json');
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  await fs.writeFile(storePath, JSON.stringify(items, null, 2), 'utf8');
}

function isRateLimited(items: StoredRequest[], email: string, now: number) {
  const windowMs = 10 * 60 * 1000;
  const recent = items.filter((i) => i.email === email && now - new Date(i.createdAt).getTime() < windowMs);
  return recent.length >= 3;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = validateDemoRequest(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: parsed.error, field: parsed.field } }, { status: 400 });
    }

    // Honeypot: bots often fill hidden "companyWebsite" field.
    if (body && typeof body === 'object' && typeof (body as Record<string, unknown>).companyWebsite === 'string' && String((body as Record<string, unknown>).companyWebsite).trim()) {
      // Silently accept to avoid tipping off bots.
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const mode = getDemoRequestStoreMode(process.env);
    const record: StoredRequest = {
      id: `demo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`,
      createdAt: new Date().toISOString(),
      source: 'landing-page',
      ...parsed.data,
    };

    if (mode === 'supabase') {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();
      const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

      // Basic rate limit: check recent rows for same email.
      const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { data: recent, error: recentError } = await supabase
        .from('demo_requests')
        .select('id, created_at')
        .eq('email', record.email)
        .gte('created_at', since)
        .limit(3);
      if (recentError) {
        // If table doesn't exist or other error, fall back to local store rather than failing the lead capture.
        console.warn('[demo-request] Supabase check failed, falling back to local store:', recentError.message);
      } else if ((recent?.length ?? 0) >= 3) {
        return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } }, { status: 429 });
      } else {
        const { error } = await supabase.from('demo_requests').insert({
          id: record.id,
          created_at: record.createdAt,
          source: record.source,
          name: record.name,
          business_name: record.businessName,
          email: record.email,
          phone: record.phone,
          business_type: record.businessType,
          message: record.message ?? null,
        });
        if (!error) {
          return NextResponse.json({ ok: true, id: record.id, mode }, { status: 201 });
        }
        console.warn('[demo-request] Supabase insert failed, falling back to local store:', error.message);
      }
    }

    // Local fallback (and default when Supabase not configured).
    try {
      const items = await readLocal();
      if (isRateLimited(items, record.email, Date.now())) {
        return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } }, { status: 429 });
      }
      items.push(record);
      // Keep file bounded.
      const trimmed = items.slice(-2000);
      await writeLocal(trimmed);
      return NextResponse.json({ ok: true, id: record.id, mode: 'local' }, { status: 201 });
    } catch (fsError) {
      console.error('[demo-request] local store failed', fsError);
      // If we are in a non-writable runtime (e.g. edge) and supabase wasn't configured, fail clearly.
      return NextResponse.json({ error: { code: 'STORAGE_UNAVAILABLE', message: 'Could not save your request right now. Please try again later.' } }, { status: 503 });
    }
  } catch (error) {
    console.error('[demo-request] failed', error);
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'Could not submit your request. Please try again.' } }, { status: 500 });
  }
}
