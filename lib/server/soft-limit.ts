import "server-only"

// For background pings (page views, referral clicks). Kept in memory so it costs no database writes.
// Each server instance counts on its own, which is enough to stop one visitor from flooding us.
const hits = new Map<string, { count: number; until: number }>()

export function tooMany(request: Request, name: string, max: number, windowSeconds: number) {
  const ip = (request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for") || "local").split(",")[0].trim()
  const now = Date.now(), key = `${name}:${ip}`
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k)
  if (hits.size > 20000) hits.clear()
  const hit = hits.get(key)
  if (!hit || hit.until < now) { hits.set(key, { count: 1, until: now + windowSeconds * 1000 }); return false }
  return ++hit.count > max
}

export const tooBig = (request: Request, bytes: number) => Number(request.headers.get("content-length") || 0) > bytes
