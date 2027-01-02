import { getActiveDeals, getProducts } from "@/lib/catalog"
import { dealPath } from "@/lib/seo"
import { AUDIENCE, mainPhoto, splitName, worldOf } from "@/lib/world"
import { defaultSelection } from "@/lib/product-pricing"

// A small static file the search box loads the first time it opens.
export const dynamic = "force-static"

export async function GET() {
  const [products, deals] = await Promise.all([getProducts(), getActiveDeals()])
  return Response.json([
    ...[...products].sort((a, b) => Number(!!a.isTester) - Number(!!b.isTester)).map(p => {
      const { name, note } = splitName(p.name)
      const world = worldOf(p)
      const size = defaultSelection(p).size
      return { href: `/product/${p.id}`, name: p.isTester ? `${name} tester` : name, note: p.isTester ? `${p.testerSize || 3}ml` : note || world.line, price: defaultSelection(p).price, image: mainPhoto(p, size), words: [p.name, p.category, AUDIENCE[p.category], world.line, world.feel, p.keywords, p.isTester ? "tester sample" : "bottle perfume"].join(" ").toLowerCase() }
    }),
    ...deals.map(d => ({ href: dealPath(d), name: d.title.split(/\s[-–—]\s/)[0], note: "Gift set", price: d.dealPrice, image: d.cover || d.imageUrl, words: [d.title, ...(d.includedItems || []), "gift set deal bundle"].join(" ").toLowerCase() })),
  ])
}
