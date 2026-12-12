export async function retryOptimisticUpdate<T>(
  attemptUpdate: (attempt: number) => Promise<T | null>,
  maxAttempts = 5,
  wait: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
): Promise<T | null> {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const result = await attemptUpdate(attempt);
    if (result !== null) return result;
    if (attempt < maxAttempts) {
      await wait(5 + Math.floor(Math.random() * 11));
    }
  }
  return null;
}
