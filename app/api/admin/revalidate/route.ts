import { revalidateTag } from "next/cache"
import { handler, readJson, requireAdmin } from "@/lib/server/guard"

const TAGS = ["catalog", "deals", "blogs", "reviews", "settings"]

// Pages are static. The admin panel calls this after a save so shoppers see the change at once.
export const POST = handler(async request => {
  await requireAdmin(request)
  const body = await readJson(request)
  const tags = (Array.isArray(body.tags) ? body.tags : []).filter((t: string) => TAGS.includes(t))
  for (const tag of tags) revalidateTag(tag, { expire: 0 })
  return Response.json({ ok: true, tags })
})
