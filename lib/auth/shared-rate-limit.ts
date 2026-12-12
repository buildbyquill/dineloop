export type LoginRateLimitRpc = (
  functionName: string,
  args: { p_key_hash: string },
) => PromiseLike<{ data: unknown; error: unknown | null }>;

export async function consumeSharedLoginAttempt(
  rpc: LoginRateLimitRpc,
  keyHash: string,
): Promise<boolean> {
  const { data, error } = await rpc('consume_staff_login_attempt', { p_key_hash: keyHash });
  if (error) throw error;
  if (typeof data !== 'boolean') throw new Error('The shared login rate limiter returned an invalid response.');
  return data;
}
