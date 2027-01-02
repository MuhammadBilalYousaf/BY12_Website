import { NextRequest, NextResponse } from "next/server"
import { FieldValue } from "firebase-admin/firestore"
import { adminDb } from "@/lib/firebase-admin"
import { tooBig, tooMany } from "@/lib/server/soft-limit"

// Counts one visit from an influencer/referral link (?coupon=CODE / ?ref=CODE).
// Only existing coupon codes are counted, so random URLs can't create junk data.
export async function POST(request: NextRequest) {
  if (tooBig(request, 2_000) || tooMany(request, "ref", 10, 3600)) return NextResponse.json({ ok: false }, { status: 429 })
  try {
    const { code } = await request.json()
    const id = String(code || "").toUpperCase().trim().replace(/\s+/g, "_")
    if (!/^[A-Z0-9_\-]{2,30}$/.test(id) || !adminDb) return NextResponse.json({ ok: false }, { status: 400 })

    const ref = adminDb.collection("coupons").doc(id)
    const snap = await ref.get()
    if (!snap.exists) return NextResponse.json({ ok: false }, { status: 404 })

    // Day key in Pakistan time
    const day = new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10)
    await ref.update({
      clicks: FieldValue.increment(1),
      [`clicksByDay.${day}`]: FieldValue.increment(1),
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("ref-click error:", error)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
