import { clean, db, handler, HttpError, isEmail, rateLimit, readJson } from "@/lib/server/guard"

export const POST = handler(async request => {
  await rateLimit(request, "unsubscribe", 10, 3600)
  const email = clean((await readJson(request)).email, 120).toLowerCase()
  if (!isEmail(email)) throw new HttpError(400, "Enter the email address you signed up with.")
  const snap = await db().collection("newsletterSubscribers").where("email", "==", email).get()
  await Promise.all(snap.docs.map(d => d.ref.delete()))
  // Same answer either way, so nobody can test who is on the list.
  return Response.json({ ok: true })
})
