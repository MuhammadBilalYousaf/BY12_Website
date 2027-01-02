import { after } from "next/server"
import { revalidateTag } from "next/cache"
import { FieldValue } from "firebase-admin/firestore"
import { clean, db, handler, HttpError, readJson, requireAdmin } from "@/lib/server/guard"
import { moveStock, sendPaymentEmail, sendStatusEmail } from "@/lib/server/orders"

const STATUSES = ["Pending", "Processing", "Shipped", "Completed", "Cancelled"]

export const PATCH = handler(async request => {
  await requireAdmin(request)
  const body = await readJson(request)
  const id = clean(body.id, 150)
  if (!id || id.includes("/")) throw new HttpError(400, "Order not found.")
  const ref = db().collection("orders").doc(id)

  if (body.payment) {
    const verified = body.payment === "verified"
    if (!verified && body.payment !== "rejected") throw new HttpError(400, "Unknown payment status.")
    const note = clean(body.note, 300)
    const snap = await ref.get()
    if (!snap.exists) throw new HttpError(404, "Order not found.")
    const order = snap.data()!
    await ref.update({ paymentStatus: body.payment, paymentNote: verified ? "" : note, ...(verified && order.status === "Pending" ? { status: "Processing" } : {}), updatedAt: FieldValue.serverTimestamp() })
    after(() => sendPaymentEmail(order, verified, note))
    return Response.json({ ok: true })
  }

  const status = clean(body.status, 20)
  if (!STATUSES.includes(status)) throw new HttpError(400, "Unknown order status.")
  let availability = false
  const order = await db().runTransaction(async tx => {
    const snap = await tx.get(ref)
    if (!snap.exists) throw new HttpError(404, "Order not found.")
    const current = snap.data()!
    if (current.status === status) return null
    // Cancelling returns stock; re-opening a cancelled order takes it again.
    const direction = status === "Cancelled" ? 1 : current.status === "Cancelled" ? -1 : 0
    if (direction) {
      const ids = [...new Set((current.items || []).map((i: any) => i.id).filter((x: string) => x && !x.startsWith("deal-")))] as string[]
      const snaps = await Promise.all(ids.map(p => tx.get(db().collection("products").doc(p))))
      availability = moveStock(tx, current.items, new Map(snaps.filter(s => s.exists).map(s => [s.id, s.data()])), direction as 1 | -1)
    }
    tx.update(ref, { status, updatedAt: FieldValue.serverTimestamp() })
    return current
  })
  if (availability) revalidateTag("catalog", { expire: 0 })
  if (order) after(() => sendStatusEmail(order, status))
  return Response.json({ ok: true })
})
