import { revalidateTag } from "next/cache"
import { FieldValue } from "firebase-admin/firestore"
import { handler, HttpError, readJson, requireAdmin } from "@/lib/server/guard"
import { readSettings, settingsRef } from "@/lib/server/settings"
import { isPayable, normalizeSettings } from "@/lib/store-settings"

export const GET = handler(async request => {
  await requireAdmin(request)
  return Response.json(await readSettings())
})

export const PUT = handler(async request => {
  const admin = await requireAdmin(request)
  const settings = normalizeSettings(await readJson(request))
  if (new Set(settings.accounts.map(a => a.id)).size !== settings.accounts.length) throw new HttpError(400, "Two payment options share the same id. Remove one and add it again.")
  const broken = settings.accounts.find(a => a.enabled && !isPayable(a))
  if (broken) throw new HttpError(400, `"${broken.label || "A payment option"}" needs a name and an account number, IBAN or QR picture before customers can use it.`)
  if (!settings.codEnabled && !settings.accounts.some(isPayable)) throw new HttpError(400, "Keep at least one way to pay switched on.")
  await settingsRef().set({ ...settings, updatedAt: FieldValue.serverTimestamp(), updatedBy: admin.uid })
  revalidateTag("settings", { expire: 0 })
  return Response.json(settings)
})
