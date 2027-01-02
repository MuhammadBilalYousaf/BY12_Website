import "server-only"
import { createHash } from "crypto"
import { getAuth } from "firebase-admin/auth"
import { adminApp, adminDb } from "@/lib/firebase-admin"

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export function db() {
  if (!adminDb) throw new HttpError(503, "The store is temporarily unavailable. Please try again shortly.")
  return adminDb
}

/** Turns thrown errors into clean JSON and never leaks internals. */
export function handler(fn: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    try {
      return await fn(request)
    } catch (error) {
      if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status })
      console.error(new URL(request.url).pathname, error instanceof Error ? error.message : "unknown error")
      return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 })
    }
  }
}

export async function readJson(request: Request): Promise<any> {
  if (Number(request.headers.get("content-length") || 0) > 200_000) throw new HttpError(413, "That is too much text for one request.")
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== "object") throw new HttpError(400, "The request could not be read.")
  return body
}

export async function getCaller(request: Request, checkRevoked = false) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!token || !adminApp) return null
  try {
    return await getAuth(adminApp).verifyIdToken(token, checkRevoked)
  } catch {
    return null
  }
}

export async function requireAdmin(request: Request) {
  const caller = await getCaller(request, true)
  if (!caller) throw new HttpError(401, "Sign in as an admin first.")
  const snap = await db().collection("admins").doc(caller.uid).get()
  if (!snap.exists || snap.data()?.role !== "admin" || snap.data()?.isActive === false) throw new HttpError(403, "Admin access is required.")
  return caller
}

/** Shared across all server instances because the counter lives in Firestore. */
export async function rateLimit(request: Request, name: string, max: number, windowSeconds: number) {
  const ip = (request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for") || "local").split(",")[0].trim()
  const bucket = Math.floor(Date.now() / (windowSeconds * 1000))
  // Only a hash is stored, never the address itself.
  const id = createHash("sha256").update(`${name}:${ip}:${bucket}`).digest("hex").slice(0, 40)
  const ref = db().collection("rateLimits").doc(id)
  const count = await db().runTransaction(async tx => {
    const snap = await tx.get(ref)
    const next = (snap.data()?.count || 0) + 1
    if (next <= max + 1) tx.set(ref, { count: next, expiresAt: new Date((bucket + 2) * windowSeconds * 1000) })
    return next
  })
  if (count > max) throw new HttpError(429, "Too many attempts. Please wait a few minutes and try again.")
}

export const clean = (value: unknown, max = 200) => (typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "")
export const cleanLong = (value: unknown, max = 2000) => (typeof value === "string" ? value.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max) : "")
export const isEmail = (value: string) => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(value) && value.length <= 120
