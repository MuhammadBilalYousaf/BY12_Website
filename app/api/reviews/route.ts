import { FieldValue } from "firebase-admin/firestore"
import { clean, cleanLong, db, handler, HttpError, rateLimit, readJson } from "@/lib/server/guard"
import { findOwnOrder } from "@/lib/server/orders"

// Only someone who received the product can review it, once per order. An admin approves it before it shows.
export const POST = handler(async request => {
  await rateLimit(request, "review", 10, 3600)
  const body = await readJson(request)
  const { order } = await findOwnOrder(body.orderId, clean(body.contact, 120))
  if (order.status !== "Completed") throw new HttpError(409, "You can review this order once it has been delivered.")
  const item = (order.items || []).find((i: any) => i.id === body.productId)
  if (!item) throw new HttpError(400, "That perfume is not part of this order.")
  const rating = Number(body.rating)
  const comment = cleanLong(body.comment, 1200)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, "Choose a rating from 1 to 5.")
  if (comment.length < 5) throw new HttpError(400, "Write a few words about the perfume.")
  const images = (Array.isArray(body.images) ? body.images : []).filter((u: unknown) => typeof u === "string" && /^https:\/\/[a-z0-9-]+\.ufs\.sh\/f\//i.test(u)).slice(0, 3)
  const id = `${order.orderId}_${item.id}`.replace(/\//g, "_")
  try {
    await db().collection("productReviews").doc(id).create({
      productId: item.id, productName: item.name, name: clean(body.name, 60) || order.customerName, email: order.customerEmail || "", role: "Verified Buyer", rating, comment,
      image: "", images, orderId: order.orderId, isVerifiedPurchase: true, isApproved: false, isFeatured: false, helpfulCount: 0,
      createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    })
  } catch (error: any) {
    if (error?.code === 6) throw new HttpError(409, "You have already reviewed this perfume.")
    throw error
  }
  return Response.json({ ok: true })
})
