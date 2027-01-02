import { NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/firebase-admin"
import { tooBig, tooMany } from "@/lib/server/soft-limit"
import { TrackEvent, VisitorProfile } from "@/lib/visitor-profile"
import { applyEvents } from "@/lib/visitor-merge"

// One visitor = one Firestore doc in "visitorProfiles". Every event is merged into it,
// so the admin sees a single tidy record per person instead of hundreds of rows.

const MAX_EVENTS = 40

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "")

function deviceFrom(ua: string) {
  if (!ua) return ""
  const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iPhone" : /Windows/i.test(ua) ? "Windows" : /Mac OS/i.test(ua) ? "Mac" : "Other"
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : ""
  return [os, browser].filter(Boolean).join(" · ")
}

export async function POST(request: NextRequest) {
  if (tooBig(request, 64_000) || tooMany(request, "track", 120, 600)) return NextResponse.json({ ok: false }, { status: 429 })
  try {
    const body = await request.json().catch(() => null)
    const visitorId = str(body?.visitorId, 80)
    const events: TrackEvent[] = Array.isArray(body?.events) ? body.events.slice(0, MAX_EVENTS) : []
    if (!/^guest_[A-Za-z0-9_]{5,70}$/.test(visitorId) || !events.length || !adminDb) {
      return NextResponse.json({ ok: false }, { status: 400 })
    }

    const ref = adminDb.collection("visitorProfiles").doc(visitorId)
    const ua = request.headers.get("user-agent") || ""

    await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(ref)
      const now = Date.now()
      const p: VisitorProfile = snap.exists
        ? (snap.data() as VisitorProfile)
        : {
            id: visitorId, firstSeen: now, lastSeen: now, visits: 1, pageViews: 0,
            landingPage: str(body?.landingPage, 200) || undefined,
            referrer: str(body?.referrer, 200) || undefined,
            device: deviceFrom(ua) || undefined,
          }
      applyEvents(p, events, now, str(body?.refCode, 30))
      // Firestore rejects undefined values
      tx.set(ref, JSON.parse(JSON.stringify(p)))
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("track error:", error)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
