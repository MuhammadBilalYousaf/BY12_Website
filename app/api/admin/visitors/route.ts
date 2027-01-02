import { db, handler, HttpError, requireAdmin } from "@/lib/server/guard"

// Admin only: list and remove visitor profiles.
export const GET = handler(async request => {
  await requireAdmin(request)
  const days = Math.min(365, Math.max(1, Number(new URL(request.url).searchParams.get("days")) || 90))
  const since = Date.now() - days * 864e5
  const snap = await db().collection("visitorProfiles").where("lastSeen", ">=", since).orderBy("lastSeen", "desc").limit(2000).get()
  return Response.json({ visitors: snap.docs.map(d => ({ ...d.data(), id: d.id })) })
})

export const DELETE = handler(async request => {
  await requireAdmin(request)
  const id = new URL(request.url).searchParams.get("id") || ""
  if (!/^guest_[A-Za-z0-9_]{5,70}$/.test(id)) throw new HttpError(400, "Visitor not found.")
  await db().collection("visitorProfiles").doc(id).delete()
  return Response.json({ ok: true })
})
