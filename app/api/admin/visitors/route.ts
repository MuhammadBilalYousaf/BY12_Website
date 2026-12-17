import { NextRequest, NextResponse } from "next/server"
import { getAuth } from "firebase-admin/auth"
import { adminDb } from "@/lib/firebase-admin"

// Admin-only: list visitor profiles. Requires a Firebase ID token of a user in "admins" with role "admin".
async function isAdmin(request: NextRequest) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "")
  if (!token || !adminDb) return false
  try {
    const decoded = await getAuth().verifyIdToken(token)
    const snap = await adminDb.collection("admins").doc(decoded.uid).get()
    return snap.exists && snap.data()?.role === "admin"
  } catch {
    return false
  }
}

export async function GET(request: NextRequest) {
  if (!(await isAdmin(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const days = Math.min(365, Math.max(1, Number(request.nextUrl.searchParams.get("days")) || 90))
  const since = Date.now() - days * 864e5
  const snap = await adminDb!
    .collection("visitorProfiles")
    .where("lastSeen", ">=", since)
    .orderBy("lastSeen", "desc")
    .limit(2000)
    .get()
  return NextResponse.json({ visitors: snap.docs.map(d => ({ ...d.data(), id: d.id })) })
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdmin(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const id = request.nextUrl.searchParams.get("id") || ""
  if (!/^guest_[A-Za-z0-9_]{5,70}$/.test(id)) return NextResponse.json({ error: "Bad id" }, { status: 400 })
  await adminDb!.collection("visitorProfiles").doc(id).delete()
  return NextResponse.json({ ok: true })
}
