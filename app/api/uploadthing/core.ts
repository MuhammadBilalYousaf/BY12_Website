import { createUploadthing, type FileRouter } from "uploadthing/next"
import { UploadThingError } from "uploadthing/server"
import { z } from "zod"
import { FieldValue } from "firebase-admin/firestore"
import { HttpError, rateLimit, requireAdmin } from "@/lib/server/guard"
import { findOwnOrder } from "@/lib/server/orders"
import { esc, layout, ownerEmail, sendMail } from "@/lib/server/mail"
import { SITE_URL } from "@/lib/seo"

const f = createUploadthing()
const ownOrder = z.object({ orderId: z.string().max(40), contact: z.string().max(120) })

async function gate<T>(fn: () => Promise<T>) {
  try { return await fn() } catch (error) { throw new UploadThingError(error instanceof HttpError ? error.message : "Upload is not available right now.") }
}
const admin = (req: Request) => gate(async () => ({ by: (await requireAdmin(req)).uid }))

// Files go straight from the browser to UploadThing, so Vercel's request size limit does not apply.
export const uploadRouter = {
  adminImage: f({ image: { maxFileSize: "8MB", maxFileCount: 8 } }).middleware(({ req }) => admin(req)).onUploadComplete(({ file }) => ({ url: file.ufsUrl })),
  adminModel: f({ "model/gltf-binary": { maxFileSize: "64MB", maxFileCount: 1 }, blob: { maxFileSize: "64MB", maxFileCount: 1 } }).middleware(({ req }) => admin(req)).onUploadComplete(({ file }) => ({ url: file.ufsUrl })),
  paymentProof: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } }).input(ownOrder)
    .middleware(({ req, input }) => gate(async () => {
      await rateLimit(req, "proof", 10, 3600)
      const { ref, order } = await findOwnOrder(input.orderId, input.contact)
      if (!order.paymentAccount) throw new HttpError(409, "This order is cash on delivery and needs no receipt.")
      if (order.paymentStatus === "verified" || order.status === "Cancelled") throw new HttpError(409, "This order no longer needs a receipt.")
      return { path: ref.path, orderId: order.orderId as string }
    }))
    .onUploadComplete(async ({ metadata, file }) => {
      const { adminDb } = await import("@/lib/firebase-admin")
      await adminDb!.doc(metadata.path).update({ paymentProofUrl: file.ufsUrl, paymentProofs: FieldValue.arrayUnion(file.ufsUrl), paymentStatus: "submitted", paymentNote: "", updatedAt: FieldValue.serverTimestamp() })
      await sendMail(ownerEmail(), `Receipt to check: ${metadata.orderId}`, layout("A payment receipt is waiting", `<p>Order <strong>${esc(metadata.orderId)}</strong> has a new payment screenshot. Check it against your account before you send the parcel.</p>`, { label: "Open orders", href: `${SITE_URL}/admin/orders` }))
      return { ok: true }
    }),
  reviewPhoto: f({ image: { maxFileSize: "4MB", maxFileCount: 3 } }).input(ownOrder)
    .middleware(({ req, input }) => gate(async () => {
      await rateLimit(req, "review-photo", 12, 3600)
      const { order } = await findOwnOrder(input.orderId, input.contact)
      if (order.status !== "Completed") throw new HttpError(409, "You can add photos once your order is delivered.")
      return {}
    }))
    .onUploadComplete(({ file }) => ({ url: file.ufsUrl })),
} satisfies FileRouter

export type UploadRouter = typeof uploadRouter
