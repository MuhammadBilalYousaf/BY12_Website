import { api } from "@/lib/store-api"

/** Shop pages are static. Call this after a save so shoppers see the change at once. */
export function refreshSite(...tags: ("catalog" | "deals" | "blogs" | "reviews" | "settings")[]) {
  return api("/api/admin/revalidate", { tags }).catch(error => console.error("The website could not be refreshed:", error))
}
