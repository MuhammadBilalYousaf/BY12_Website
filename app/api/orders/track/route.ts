import { clean, db, handler, rateLimit, readJson } from "@/lib/server/guard"
import { findOwnOrder, publicOrder } from "@/lib/server/orders"

export const POST = handler(async request => {
  await rateLimit(request, "track", 20, 600)
  const body = await readJson(request)
  const { order } = await findOwnOrder(body.orderId, clean(body.contact, 120))
  const reviews = order.status === "Completed" ? await db().collection("productReviews").where("orderId", "==", order.orderId).get() : null
  return Response.json({ order: publicOrder(order), reviewed: reviews?.docs.map(d => d.data().productId) || [] })
})
