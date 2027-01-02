import { after } from "next/server"
import { createHash, randomBytes } from "crypto"
import { FieldValue } from "firebase-admin/firestore"
import { clean, db, handler, HttpError, isEmail, rateLimit, readJson } from "@/lib/server/guard"
import { layout, sendMail } from "@/lib/server/mail"
import { SITE_URL } from "@/lib/seo"

export const POST = handler(async request => {
  await rateLimit(request, "newsletter", 5, 3600)
  const email = clean((await readJson(request)).email, 120).toLowerCase()
  if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address.")
  const existing = await db().collection("newsletterSubscribers").where("email", "==", email).limit(1).get()
  if (!existing.empty) throw new HttpError(409, "This email is already on the list. Look for your code in your inbox.")
  const code = `WELCOME${randomBytes(4).toString("hex").toUpperCase()}`
  const expiry = new Date(Date.now() + 30 * 86400000).toISOString()
  const now = new Date().toISOString()
  // One document per address, so two quick clicks can never create two codes.
  const id = createHash("sha256").update(email).digest("hex").slice(0, 32)
  const batch = db().batch()
  batch.create(db().collection("newsletterSubscribers").doc(id), { email, subscribedAt: FieldValue.serverTimestamp(), status: "active" })
  batch.create(db().collection("coupons").doc(code), { code, discountType: "percentage", discountValue: 10, minPurchase: 0, maxDiscount: 0, usageLimit: 1, usedCount: 0, isActive: true, allowedEmails: [email], isPersonalized: true, subscriberEmail: email, expiryDate: expiry, createdAt: now, updatedAt: now, usedByEmails: [] })
  try { await batch.commit() } catch (error: any) {
    if (error?.code === 6) throw new HttpError(409, "This email is already on the list. Look for your code in your inbox.")
    throw error
  }
  after(() => sendMail(email, "Your 10% code from BY12", layout("Here is 10% off your first order", `<p>Use this code at checkout with this email address:</p><p style="font-size:24px;letter-spacing:2px;color:#8a6320"><strong>${code}</strong></p><p>It works once and is valid for 30 days.</p><p style="font-size:13px;color:#66756e"><a href="${SITE_URL}/unsubscribe" style="color:#66756e">Stop these emails</a></p>`, { label: "Choose a perfume", href: `${SITE_URL}/shop` })))
  return Response.json({ ok: true })
})
