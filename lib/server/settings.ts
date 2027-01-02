import "server-only"
import { unstable_cache } from "next/cache"
import { db } from "@/lib/server/guard"
import { isPayable, normalizeSettings, type StoreSettings } from "@/lib/store-settings"

export const settingsRef = () => db().collection("settings").doc("storefront")

/** Always fresh. Used when money is involved. */
export async function readSettings(): Promise<StoreSettings> {
  return normalizeSettings((await settingsRef().get()).data())
}

/** What shoppers may see: only accounts that are switched on and complete. */
export const getPublicSettings = unstable_cache(async (): Promise<StoreSettings> => {
  const settings = await readSettings()
  return { ...settings, accounts: settings.accounts.filter(isPayable) }
}, ["public-settings"], { tags: ["settings"], revalidate: false })
