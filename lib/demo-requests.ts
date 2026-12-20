export type DemoRequestInput = {
  name: string;
  businessName: string;
  email: string;
  phone: string;
  businessType: string;
  message?: string;
};

export type DemoRequestRecord = DemoRequestInput & {
  id: string;
  createdAt: string;
  source: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+()\-\s\d]{7,20}$/;

export function validateDemoRequest(input: unknown): { ok: true; data: DemoRequestInput } | { ok: false; error: string; field?: string } {
  if (!input || typeof input !== 'object') return { ok: false, error: 'Invalid request body.' };
  const body = input as Record<string, unknown>;
  const name = String(body.name ?? '').trim();
  const businessName = String(body.businessName ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const phone = String(body.phone ?? '').trim();
  const businessType = String(body.businessType ?? '').trim();
  const message = String(body.message ?? '').trim();

  if (name.length < 2 || name.length > 80) return { ok: false, error: 'Please enter your full name.', field: 'name' };
  if (businessName.length < 2 || businessName.length > 120) return { ok: false, error: 'Please enter your business name.', field: 'businessName' };
  if (!EMAIL_RE.test(email) || email.length > 120) return { ok: false, error: 'Please enter a valid work email address.', field: 'email' };
  if (!PHONE_RE.test(phone)) return { ok: false, error: 'Please enter a valid phone number.', field: 'phone' };
  const allowedTypes = ['Restaurant', 'Cafe', 'Bakery', 'Cloud Kitchen', 'Other'];
  if (!allowedTypes.includes(businessType)) return { ok: false, error: 'Please select a business type.', field: 'businessType' };
  if (message.length > 1000) return { ok: false, error: 'Message is too long (max 1000 characters).', field: 'message' };

  return { ok: true, data: { name, businessName, email, phone, businessType, message: message || undefined } };
}

export function getDemoRequestStoreMode(env: Record<string, string | undefined>) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (url && key) return 'supabase' as const;
  return 'local' as const;
}

