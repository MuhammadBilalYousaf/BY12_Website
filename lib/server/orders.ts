import "server-only"
import { randomBytes } from "crypto"
import { FieldValue, type Transaction } from "firebase-admin/firestore"
import { clean, db, HttpError, isEmail } from "@/lib/server/guard"
import { esc, layout, ownerEmail, rs, sendMail } from "@/lib/server/mail"
import { variantPrice } from "@/lib/product-pricing"
import { shippingFor, type StoreSettings } from "@/lib/store-settings"
import { SITE_URL } from "@/lib/seo"

export interface RequestedItem { productId: string; size?: number; quantity: number; dealId?: string }
export interface PricedItem { id: string; name: string; price: number; quantity: number; imageUrl: string; selectedSize: number | null; selectedPrice: number; isTester: boolean; dealId: string | null }
export interface Quote { items: PricedItem[]; subtotal: number; discount: number; couponCode: string | null; advanceDiscount: number; shipping: number; total: number; couponError?: string }

type Reader = Pick<Transaction, "get">
const direct: Reader = { get: ((ref: any) => ref.get()) as any }

export function parseItems(raw: unknown): RequestedItem[] {
  if (!Array.isArray(raw) || !raw.length) throw new HttpError(400, "Your bag is empty.")
  if (raw.length > 30) throw new HttpError(400, "That is too many different items for one order.")
  const merged = new Map<string, RequestedItem>()
  for (const item of raw) {
    const dealId = clean(item?.dealId, 100) || undefined
    const productId = clean(item?.productId, 150)
    const quantity = Number(item?.quantity)
    const size = item?.size === undefined || item?.size === null ? undefined : Number(item.size)
    if ((!productId && !dealId) || /\//.test(productId + (dealId || "")) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20 || (size !== undefined && !Number.isFinite(size))) {
      throw new HttpError(400, "One item in your bag could not be read. Remove it and add it again.")
    }
    const key = `${dealId || productId}:${size ?? ""}`
    const old = merged.get(key)
    merged.set(key, { productId, dealId, size, quantity: Math.min(20, quantity + (old?.quantity || 0)) })
  }
  return [...merged.values()]
}

const couponId = (code: string) => code.toUpperCase().trim().replace(/\s+/g, "_")

/** Every rule a coupon has, checked against the database only. */
function couponDiscount(coupon: any, subtotal: number, email: string) {
  const fail = (message: string) => ({ discount: 0, error: message })
  if (!coupon || !coupon.isActive) return fail("This code is not active.")
  if (coupon.trackingOnly) return fail("This code does not give a discount.")
  if (coupon.expiryDate && new Date(coupon.expiryDate).getTime() < Date.now()) return fail("This code has expired.")
  if (coupon.usageLimit > 0 && (coupon.usedCount || 0) >= coupon.usageLimit) return fail("This code has already been used.")
  if (coupon.minPurchase > 0 && subtotal < coupon.minPurchase) return fail(`This code needs an order of at least ${rs(coupon.minPurchase)}.`)
  if (coupon.allowedEmails?.length) {
    if (!email) return fail("This code is personal. Enter the email address it was sent to.")
    if (!coupon.allowedEmails.some((e: string) => e.toLowerCase().trim() === email)) return fail("This code belongs to a different email address.")
    if (coupon.usedByEmails?.some((e: string) => e.toLowerCase().trim() === email)) return fail("You have already used this code.")
  }
  const value = Number(coupon.discountValue) || 0
  let discount = coupon.discountType === "percentage" ? (subtotal * value) / 100 : value
  if (coupon.discountType === "percentage" && coupon.maxDiscount > 0) discount = Math.min(discount, coupon.maxDiscount)
  return { discount: Math.max(0, Math.min(subtotal, Math.round(discount))), error: undefined }
}

const photo = (p: any, size?: number) => {
  const v = p.sizeVariants?.find((x: any) => Number(x.size) === size)
  return p.media?.[String(size)]?.cutout || v?.images?.[0] || p.imageUrl || p.images?.[0] || ""
}

/** The only place an order is priced. Prices sent by the browser are ignored. */
export async function priceOrder(items: RequestedItem[], opts: { settings: StoreSettings; couponCode?: string; email?: string; advance?: boolean; reader?: Reader }) {
  const reader = opts.reader || direct
  const coupon = opts.couponCode ? couponId(opts.couponCode) : ""
  if (coupon && !/^[A-Z0-9_-]{2,40}$/.test(coupon)) throw new HttpError(400, "That code is not valid.")
  const productIds = [...new Set(items.filter(i => !i.dealId).map(i => i.productId))]
  const dealIds = [...new Set(items.filter(i => i.dealId).map(i => i.dealId!))]
  const [products, deals, couponSnap] = await Promise.all([
    Promise.all(productIds.map(id => reader.get(db().collection("products").doc(id)))),
    Promise.all(dealIds.map(id => reader.get(db().collection("deals").doc(id)))),
    coupon ? reader.get(db().collection("coupons").doc(coupon)) : null,
  ])
  const productMap = new Map(products.map(s => [s.id, s.data() as any]))
  const dealMap = new Map(deals.map(s => [s.id, s.data() as any]))

  const priced = items.map((item): PricedItem => {
    if (item.dealId) {
      const deal = dealMap.get(item.dealId)
      const ends = deal?.endDate ? (deal.endDate.toDate?.() || new Date(deal.endDate)) : null
      if (!deal?.isActive || (ends && ends.getTime() < Date.now())) throw new HttpError(409, `The set "${deal?.title || "in your bag"}" has ended. Remove it to continue.`)
      return { id: `deal-${item.dealId}`, dealId: item.dealId, name: deal.title, price: deal.dealPrice, selectedPrice: deal.dealPrice, quantity: item.quantity, imageUrl: deal.cover || deal.imageUrl || "", selectedSize: null, isTester: false }
    }
    const p = productMap.get(item.productId)
    if (!p) throw new HttpError(409, "A perfume in your bag is no longer sold. Remove it to continue.")
    if (p.isTester) {
      if ((p.testerQuantity || 0) < 1) throw new HttpError(409, `${p.name} is out of stock.`)
      return { id: item.productId, dealId: null, name: p.name, price: p.price, selectedPrice: p.price, quantity: 1, imageUrl: photo(p), selectedSize: p.testerSize || p.size || 3, isTester: true }
    }
    const variants: any[] = p.sizeVariants || []
    const variant = variants.length ? variants.find(v => Number(v.size) === item.size) || (item.size === undefined && variants.length === 1 ? variants[0] : null) : null
    if (variants.length && !variant) throw new HttpError(409, `Choose a size for ${p.name} again.`)
    const stock = Number(variant ? variant.stock : p.stock) || 0
    if (stock < item.quantity) throw new HttpError(409, stock ? `Only ${stock} of ${p.name}${variant ? ` ${variant.size}ml` : ""} left. Lower the quantity to continue.` : `${p.name}${variant ? ` ${variant.size}ml` : ""} just sold out. Remove it to continue.`)
    const price = variant ? variantPrice(variant) : p.onSale && p.salePrice ? p.salePrice : p.price
    return { id: item.productId, dealId: null, name: p.name, price, selectedPrice: price, quantity: item.quantity, imageUrl: photo(p, variant?.size), selectedSize: variant ? Number(variant.size) : p.size || null, isTester: false }
  })

  const subtotal = priced.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const result = coupon ? couponDiscount(couponSnap?.exists ? couponSnap.data() : null, subtotal, (opts.email || "").toLowerCase().trim()) : { discount: 0, error: undefined }
  const afterCoupon = subtotal - result.discount
  const advanceDiscount = opts.advance ? Math.round((afterCoupon * opts.settings.advanceDiscountPercent) / 100) : 0
  const shipping = shippingFor(subtotal, opts.settings)
  const quote: Quote = { items: priced, subtotal, discount: result.discount, couponCode: coupon && !result.error ? coupon : null, advanceDiscount, shipping, total: afterCoupon - advanceDiscount + shipping, ...(result.error ? { couponError: result.error } : {}) }
  return { quote, productMap, coupon: couponSnap?.data() as any }
}

/** Adds (+1) or removes (-1) stock for the ordered items. Returns true if anything sold out or came back. */
export function moveStock(tx: Transaction, items: { id: string; quantity: number; selectedSize?: number | null }[], productMap: Map<string, any>, direction: 1 | -1) {
  let availabilityChanged = false
  for (const id of new Set(items.map(i => i.id))) {
    const p = productMap.get(id)
    if (!p) continue
    const lines = items.filter(i => i.id === id)
    const update: Record<string, any> = { updatedAt: FieldValue.serverTimestamp() }
    if (p.isTester) {
      const next = Math.max(0, (p.testerQuantity || 0) + direction * lines.reduce((n, l) => n + l.quantity, 0))
      if ((next > 0) !== ((p.testerQuantity || 0) > 0)) availabilityChanged = true
      Object.assign(update, { testerQuantity: next, inStock: next > 0, status: next > 0 ? "Active" : "Out of Stock" })
    } else if (p.sizeVariants?.length) {
      const variants = p.sizeVariants.map((v: any) => {
        const moved = lines.filter(l => Number(l.selectedSize) === Number(v.size)).reduce((n, l) => n + l.quantity, 0)
        const stock = Math.max(0, (v.stock || 0) + direction * moved)
        if ((stock > 0) !== ((v.stock || 0) > 0)) availabilityChanged = true
        return { ...v, stock }
      })
      const stock = variants.reduce((n: number, v: any) => n + (v.stock || 0), 0)
      Object.assign(update, { sizeVariants: variants, stock, inStock: stock > 0, status: stock > 0 ? "Active" : "Out of Stock" })
    } else {
      const stock = Math.max(0, (p.stock || 0) + direction * lines.reduce((n, l) => n + l.quantity, 0))
      if ((stock > 0) !== ((p.stock || 0) > 0)) availabilityChanged = true
      Object.assign(update, { stock, inStock: stock > 0, status: stock > 0 ? "Active" : "Out of Stock" })
    }
    tx.update(db().collection("products").doc(id), update)
  }
  return availabilityChanged
}

export const newOrderId = () => `BY-${Date.now().toString(36).toUpperCase().slice(-6)}${randomBytes(3).toString("hex").toUpperCase()}`

/** Finds an order only when the caller also knows the email or phone on it. */
export async function findOwnOrder(orderId: string, contact: string) {
  const id = clean(orderId, 40).toUpperCase().replace(/^#/, "")
  const who = contact.toLowerCase().trim()
  const notFound = new HttpError(404, "We could not find an order with those details. Check the order number and the phone or email you used.")
  if (!id || !who) throw notFound
  const snap = await db().collection("orders").where("orderId", "==", id).limit(1).get()
  const doc = snap.docs[0]
  if (!doc) throw notFound
  const order = doc.data()
  const digits = (v: string) => v.replace(/\D/g, "").slice(-10)
  const matches = isEmail(who) ? (order.customerEmail || "").toLowerCase() === who : digits(who).length === 10 && digits(order.customerPhone || "") === digits(who)
  if (!matches) throw notFound
  return { ref: doc.ref, order }
}

/** The parts of an order its owner may see again. */
export function publicOrder(order: any) {
  const created = order.createdAt?.toDate?.() || new Date()
  return {
    orderId: order.orderId, status: order.status, createdAt: created.toISOString(),
    customerName: order.customerName, city: order.shippingAddress?.city || "",
    items: (order.items || []).map((i: any) => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity, imageUrl: i.imageUrl || "", selectedSize: i.selectedSize ?? null, dealId: i.dealId ?? null })),
    subtotal: order.subtotal || 0, discount: order.discount || 0, advanceDiscount: order.advanceDiscount || 0, shipping: order.shipping || 0, total: order.total || 0,
    paymentMethod: order.paymentMethod, paymentStatus: order.paymentStatus || "cod", paymentNote: order.paymentNote || "",
    paymentAccount: order.paymentAccount || null, hasProof: !!order.paymentProofUrl,
  }
}

const itemRows = (items: PricedItem[]) => `<table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;font-size:15px">${items.map(i => `<tr><td style="padding:10px 0;border-bottom:1px solid #ece6da">${esc(i.name)}${i.selectedSize ? `, ${i.selectedSize}ml` : ""} &times; ${i.quantity}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #ece6da;white-space:nowrap">${rs(i.price * i.quantity)}</td></tr>`).join("")}</table>`

export async function sendOrderEmails(o: any) {
  const a = o.shippingAddress
  const totals = `<p style="margin:0">Subtotal ${rs(o.subtotal)}<br>${o.discount ? `Discount (${esc(o.couponCode)}) -${rs(o.discount)}<br>` : ""}${o.advanceDiscount ? `Advance payment discount -${rs(o.advanceDiscount)}<br>` : ""}Delivery ${o.shipping ? rs(o.shipping) : "free"}<br><strong>Total ${rs(o.total)}</strong></p>`
  const address = `<p>${esc(o.customerName)}<br>${esc(a.street)}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.zipCode)}<br>${esc(o.customerPhone)}</p>`
  const pay = o.paymentStatus === "cod" ? `<p>Please keep ${rs(o.total)} in cash ready for the rider.</p>` : `<p>You chose to pay by ${esc(o.paymentMethod)}. We confirm your order once we have checked your receipt.</p>`
  const track = `${SITE_URL}/track-order?order=${encodeURIComponent(o.orderId)}`
  await Promise.all([
    o.customerEmail ? sendMail(o.customerEmail, `We have your BY12 order ${o.orderId}`, layout(`Thank you, ${o.customerName.split(" ")[0]}. We have your order.`, `<p>Your order number is <strong>${esc(o.orderId)}</strong>.</p>${itemRows(o.items)}${totals}${pay}${address}`, { label: "Track this order", href: track })) : null,
    sendMail(ownerEmail(), `New order ${o.orderId}, ${rs(o.total)}`, layout(`New order ${o.orderId}`, `<p>Payment: ${esc(o.paymentMethod)}</p>${itemRows(o.items)}${totals}${address}<p>${esc(o.customerEmail || "No email given")}</p>${o.note ? `<p>Note: ${esc(o.note)}</p>` : ""}`, { label: "Open orders", href: `${SITE_URL}/admin/orders` }), o.customerEmail || undefined),
  ])
}

const STATUS_COPY: Record<string, [string, string]> = {
  Processing: ["We are packing your order", "Your perfume is being packed. We will email you again when it leaves."],
  Shipped: ["Your order is on its way", "Your parcel has left us. Please keep your phone on so the rider can reach you."],
  Completed: ["Your order was delivered", "We hope you enjoy it. You can leave a review from the tracking page."],
  Cancelled: ["Your order was cancelled", "This order has been cancelled. If you did not expect this, reply to this email."],
}

export async function sendStatusEmail(order: any, status: string) {
  const copy = STATUS_COPY[status]
  if (!copy || !order.customerEmail) return
  await sendMail(order.customerEmail, `${copy[0]}: ${order.orderId}`, layout(copy[0], `<p>${copy[1]}</p><p>Order <strong>${esc(order.orderId)}</strong>, ${rs(order.total)}.</p>`, { label: "Track this order", href: `${SITE_URL}/track-order?order=${encodeURIComponent(order.orderId)}` }))
}

export async function sendPaymentEmail(order: any, verified: boolean, note: string) {
  if (!order.customerEmail) return
  const track = { label: verified ? "Track this order" : "Send a new receipt", href: `${SITE_URL}/track-order?order=${encodeURIComponent(order.orderId)}` }
  await sendMail(order.customerEmail, verified ? `Payment confirmed for ${order.orderId}` : `Please resend your receipt for ${order.orderId}`,
    layout(verified ? "Your payment is confirmed" : "We could not confirm your payment", verified ? `<p>We received ${rs(order.total)}. Your order is now being packed.</p>` : `<p>${esc(note) || "The receipt did not match a payment in our account."}</p><p>Open your order and upload the receipt again.</p>`, track))
}
