type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export function rateLimit(key: string, max: number, windowMs = 60_000) {
  const now = Date.now()
  const current = buckets.get(key)
  if (!current || current.resetAt <= now) {
    const next = { count: 1, resetAt: now + windowMs }
    buckets.set(key, next)
    return { allowed: true, remaining: max - 1 }
  }
  if (current.count >= max) {
    return { allowed: false, remaining: 0, retryAfterMs: current.resetAt - now }
  }
  current.count += 1
  buckets.set(key, current)
  return { allowed: true, remaining: max - current.count }
}