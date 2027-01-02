import { randomBytes } from "crypto"
import { getAuth } from "firebase-admin/auth"
import { FieldValue } from "firebase-admin/firestore"
import { adminApp } from "@/lib/firebase-admin"
import { clean, db, handler, HttpError, isEmail, readJson, requireAdmin } from "@/lib/server/guard"
import { layout, sendMail } from "@/lib/server/mail"

// Replaces the public admin sign-up page: only an admin can add another admin.
export const GET = handler(async request => {
  const me = await requireAdmin(request)
  const snap = await db().collection("admins").get()
  return Response.json({ team: snap.docs.map(d => ({ id: d.id, name: d.data().name || "", email: d.data().email || "", me: d.id === me.uid })) })
})

export const POST = handler(async request => {
  const me = await requireAdmin(request)
  const body = await readJson(request)
  const email = clean(body.email, 120).toLowerCase()
  const name = clean(body.name, 60)
  if (!isEmail(email) || !name) throw new HttpError(400, "Enter a name and a valid email address.")
  const auth = getAuth(adminApp!)
  const user = await auth.getUserByEmail(email).catch(() => auth.createUser({ email, displayName: name, password: randomBytes(24).toString("base64url") }))
  // Someone could have signed up with this address before its real owner. Lock them out before giving access.
  if (!user.emailVerified) {
    await auth.updateUser(user.uid, { password: randomBytes(24).toString("base64url") })
    await auth.revokeRefreshTokens(user.uid)
  }
  await db().collection("admins").doc(user.uid).set({ name, email, role: "admin", isActive: true, addedBy: me.uid, createdAt: FieldValue.serverTimestamp() }, { merge: true })
  const link = await auth.generatePasswordResetLink(email)
  const sent = await sendMail(email, "You can now manage the BY12 store", layout("You are now a BY12 admin", "<p>Set your password with the button below, then sign in to the admin panel.</p>", { label: "Set password", href: link }))
  return Response.json({ ok: true, emailSent: sent })
})

export const DELETE = handler(async request => {
  const me = await requireAdmin(request)
  const id = clean((await readJson(request)).id, 128)
  if (!id || id.includes("/")) throw new HttpError(400, "Admin not found.")
  if (id === me.uid) throw new HttpError(409, "You cannot remove yourself.")
  await db().collection("admins").doc(id).delete()
  return Response.json({ ok: true })
})
