/**
 * Small in-memory limiter. Each server instance counts on its own, so this
 * slows abuse but isn't a hard cap: set one in Vercel Firewall too.
 */
export function createRateLimit({ max, windowMs, maxKeys = 5000 }: { max: number; windowMs: number; maxKeys?: number }) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return false;
    recent.push(now);
    hits.delete(key); // re-insert, so the oldest key is first
    hits.set(key, recent);
    if (hits.size > maxKeys) hits.delete(hits.keys().next().value!);
    return true;
  };
}
