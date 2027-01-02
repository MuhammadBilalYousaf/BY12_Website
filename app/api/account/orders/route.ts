import { db, getCaller, handler, HttpError } from "@/lib/server/guard"
import { publicOrder } from "@/lib/server/orders"

/** The signed-in customer's own orders. Orders placed as a guest join in only when the email is verified. */
export const GET = handler(async request => {
  const caller = await getCaller(request)
  if (!caller) throw new HttpError(401, "Sign in to see your orders.")
  const orders = db().collection("orders")
  const email = caller.email_verified ? caller.email?.toLowerCase() : undefined
  const [own, guest] = await Promise.all([orders.where("userId", "==", caller.uid).limit(50).get(), email ? orders.where("customerEmail", "==", email).limit(50).get() : null])
  const all = new Map([...own.docs, ...(guest?.docs || [])].map(d => [d.id, d.data()]))
  const list = [...all.values()].map(o => ({ ...publicOrder(o), contact: o.customerPhone || o.customerEmail })).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return Response.json({ orders: list, emailVerified: !!caller.email_verified })
})
