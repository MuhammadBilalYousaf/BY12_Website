import "server-only"
import { getProducts } from "@/lib/catalog"
import { lowestPrice } from "@/lib/product-pricing"
import { cutoutFor, splitName, worldOf } from "@/lib/world"
import type { Scent } from "@/components/store/scent-arch"

/** The perfumes that have a room of their own, with today's prices. */
export async function getScents(): Promise<Scent[]> {
  const products = (await getProducts()).filter(p => !p.isTester)
  return (["signature", "ravla", "coffeeno"] as const).flatMap(bottle => {
    const p = products.find(x => x.name.toLowerCase().startsWith(bottle)), photo = p && cutoutFor(p, 50)
    return p && photo ? [{ bottle, name: splitName(p.name).name, line: worldOf(p).line, href: `/product/${p.id}`, photo, from: lowestPrice(p) }] : []
  })
}
