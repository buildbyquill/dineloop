export function isDemoAuthenticationAllowed(
  env: Record<string, string | undefined>,
  adapterName: 'local' | 'supabase',
): boolean {
  return env.NODE_ENV !== 'production' && env.TF_DEMO_AUTH !== 'off' && adapterName === 'local';
}
