import { after } from "next/server"
import { FieldValue } from "firebase-admin/firestore"
import { clean, cleanLong, db, handler, HttpError, isEmail, rateLimit, readJson } from "@/lib/server/guard"
import { esc, layout, ownerEmail, sendMail } from "@/lib/server/mail"

export const POST = handler(async request => {
  await rateLimit(request, "contact", 5, 3600)
  const body = await readJson(request)
  const name = clean(body.name, 80)
  const email = clean(body.email, 120).toLowerCase()
  const phone = clean(body.phone, 25)
  const subject = clean(body.subject, 120) || "Question from the website"
  const message = cleanLong(body.message, 3000)
  if (!name || !isEmail(email)) throw new HttpError(400, "Enter your name and a valid email address.")
  if (message.length < 5) throw new HttpError(400, "Write your message first.")
  const [firstName, ...rest] = name.split(" ")
  const ref = await db().collection("contactMessages").add({ firstName, lastName: rest.join(" "), name, email, phone, subject, message, status: "unread", isRead: false, createdAt: FieldValue.serverTimestamp() })
  after(() => sendMail(ownerEmail(), `Website message: ${subject}`, layout(subject, `<p>${esc(message).replace(/\n/g, "<br>")}</p><p>${esc(name)}<br>${esc(email)}<br>${esc(phone)}</p>`), email))
  return Response.json({ ok: true, id: ref.id })
})
