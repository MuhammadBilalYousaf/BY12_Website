import { after } from "next/server"
import { FieldValue } from "firebase-admin/firestore"
import { clean, cleanLong, db, handler, HttpError, isEmail, rateLimit, readJson } from "@/lib/server/guard"
import { esc, layout, ownerEmail, sendMail } from "@/lib/server/mail"

export const POST = handler(async request => {
  await rateLimit(request, "tester-request", 4, 3600)
  const b = await readJson(request)
  const scents = (Array.isArray(b.scents) ? b.scents : []).map((x: unknown) => clean(x, 40)).filter(Boolean).slice(0, 10)
  const record = { firstName: clean(b.firstName, 50), lastName: clean(b.lastName, 50), email: clean(b.email, 120).toLowerCase(), phone: clean(b.phone, 25), age: clean(b.age, 20), location: clean(b.location, 100), fragrancePreferences: scents.join(", "), experience: clean(b.experience, 40), howYouHeardAboutUs: clean(b.heard, 60), message: cleanLong(b.message, 1500) }
  if (!record.firstName || !isEmail(record.email)) throw new HttpError(400, "Enter your name and a valid email address.")
  const ref = await db().collection("testerRequests").add({ ...record, status: "pending", createdAt: FieldValue.serverTimestamp() })
  after(() => Promise.all([
    sendMail(record.email, "We have your tester application", layout(`Thank you, ${record.firstName}`, "<p>We read every application ourselves. If you are a good fit for the next round, we will write to you at this address.</p>")),
    sendMail(ownerEmail(), `Tester application: ${record.firstName} ${record.lastName}`, layout("New tester application", Object.entries(record).map(([k, v]) => `<p><strong>${k}</strong><br>${esc(v)}</p>`).join("")), record.email),
  ]))
  return Response.json({ ok: true, id: ref.id })
})
