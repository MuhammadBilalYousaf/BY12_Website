import { clean, handler, rateLimit, readJson } from "@/lib/server/guard"
import { parseItems, priceOrder } from "@/lib/server/orders"
import { readSettings } from "@/lib/server/settings"

// Real totals for a bag, including a coupon. Used by the bag and the checkout.
export const POST = handler(async request => {
  await rateLimit(request, "quote", 60, 600)
  const body = await readJson(request)
  const settings = await readSettings()
  const { quote } = await priceOrder(parseItems(body.items), { settings, couponCode: clean(body.couponCode, 40), email: clean(body.email, 120), advance: body.advance === true })
  return Response.json(quote)
})
