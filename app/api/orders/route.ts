import { after } from "next/server"
import { revalidateTag } from "next/cache"
import { FieldValue } from "firebase-admin/firestore"
import { clean, cleanLong, db, getCaller, handler, HttpError, isEmail, rateLimit, readJson } from "@/lib/server/guard"
import { moveStock, newOrderId, parseItems, priceOrder, publicOrder, sendOrderEmails } from "@/lib/server/orders"
import { readSettings } from "@/lib/server/settings"
import { isPayable } from "@/lib/store-settings"
import { normalizePkMobile } from "@/lib/phone"

export const maxDuration = 30

export const POST = handler(async request => {
  await rateLimit(request, "order", 8, 3600)
  const body = await readJson(request)
  const caller = await getCaller(request)
  const items = parseItems(body.items)

  const customerName = clean(body.name, 80)
  const phone = normalizePkMobile(clean(body.phone, 25))
  const email = clean(body.email, 120).toLowerCase()
  const shippingAddress = { street: clean(body.address, 250), city: clean(body.city, 60), state: clean(body.province, 60), zipCode: clean(body.postalCode, 12), country: "Pakistan" }
  if (customerName.length < 2) throw new HttpError(400, "Enter your full name.")
  if (!phone) throw new HttpError(400, "Enter a Pakistani mobile number, for example 0300 1234567.")
  if (email && !isEmail(email)) throw new HttpError(400, "That email address does not look right.")
  if (shippingAddress.street.length < 6) throw new HttpError(400, "Enter your full address with house and street.")
  if (!shippingAddress.city || !shippingAddress.state) throw new HttpError(400, "Enter your city and province.")
  // Sent again after a lost connection? The same key returns the same order.
  const key = clean(body.orderKey, 60)
  if (!/^[a-zA-Z0-9-]{16,60}$/.test(key)) throw new HttpError(400, "Please reload the page and try again.")

  const settings = await readSettings()
  const methodId = clean(body.paymentMethod, 40)
  const account = methodId === "cod" ? null : settings.accounts.find(a => a.id === methodId && isPayable(a))
  if (methodId === "cod" ? !settings.codEnabled : !account) throw new HttpError(409, "That payment option is no longer available. Choose another one.")

  const ref = db().collection("orders").doc(`web_${key}`)
  let created = true
  let soldOut = false
  const couponCode = clean(body.couponCode, 40)
  const order = await db().runTransaction(async tx => {
    const existing = await tx.get(ref)
    if (existing.exists) { created = false; return existing.data()! }
    const { quote, productMap, coupon } = await priceOrder(items, { settings, couponCode, email, advance: !!account, reader: tx })
    if (quote.couponError) throw new HttpError(409, quote.couponError)
    if (Number.isFinite(body.expectedTotal) && Math.round(body.expectedTotal) !== quote.total) throw new HttpError(409, "A price in your bag just changed. We updated your total, please check it and order again.")
    const record = {
      orderId: newOrderId(), userId: caller?.uid || "guest", customerName, customerEmail: email || caller?.email?.toLowerCase() || "", customerPhone: phone, shippingAddress,
      note: cleanLong(body.note, 400), items: quote.items, subtotal: quote.subtotal, shipping: quote.shipping, tax: 0, total: quote.total,
      discount: quote.discount, advanceDiscount: quote.advanceDiscount, couponCode: quote.couponCode,
      referralCode: clean(body.referralCode, 40).toUpperCase() || null, status: "Pending",
      paymentMethod: account ? account.label : "Cash on Delivery", paymentStatus: account ? "awaiting_proof" : "cod",
      paymentAccount: account ? { id: account.id, kind: account.kind, label: account.label, accountTitle: account.accountTitle, accountNumber: account.accountNumber, iban: account.iban, qrUrl: account.qrUrl, instructions: account.instructions } : null,
      paymentProofUrl: "",
    }
    soldOut = moveStock(tx, quote.items, productMap, -1)
    if (quote.couponCode) {
      tx.update(db().collection("coupons").doc(quote.couponCode), { usedCount: FieldValue.increment(1), ...(coupon?.isPersonalized && email ? { usedByEmails: FieldValue.arrayUnion(email) } : {}), updatedAt: FieldValue.serverTimestamp() })
    }
    tx.create(ref, { ...record, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() })
    return record
  })

  // Product pages are static, so rebuild them only when something sells out.
  if (soldOut) revalidateTag("catalog", { expire: 0 })
  if (created) after(() => sendOrderEmails(order))
  return Response.json({ order: publicOrder(order), contact: phone })
})
