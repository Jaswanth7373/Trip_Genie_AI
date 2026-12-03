const hits = new Map<string, number[]>();
/** Simple in-memory sliding window (per server instance). Use Redis/Upstash in production. */
export function rateLimit(key: string, limit = parseInt(process.env.AI_RATE_LIMIT_PER_MIN ?? "20", 10), windowMs = 60_000): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) { hits.set(key, arr); return false; }
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return true;
}
export const clientKey = (req: Request) => (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
