/**
 * Pure username/email normalisation shared by the local and Supabase auth
 * paths. Keeping it free of Node built-ins lets the Cloudflare Worker bundle
 * import it without pulling in the file-backed account store.
 */
export function normalizeUsername(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}
