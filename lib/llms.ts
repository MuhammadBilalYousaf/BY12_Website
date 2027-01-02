import "server-only"
import { getActiveDeals, getProducts, getPublishedBlogs, getReviews } from "@/lib/catalog"
import { bottleOptions, GUIDES, listedNotes } from "@/lib/buying-guide"
import { CITIES } from "@/lib/cities"
import { storeFaq } from "@/lib/faq"
import { ratingFor } from "@/lib/ratings"
import { getPublicSettings } from "@/lib/server/settings"
import { absoluteUrl, dealPath, plainText, SOCIAL_LINKS } from "@/lib/seo"
import { AUDIENCE, rupees, splitName, worldOf } from "@/lib/world"

/** Plain-text guide to the shop for AI assistants. The full version adds descriptions and answers. */
export async function llmsText(full: boolean) {
  const [products, deals, blogs, { reviews }, settings] = await Promise.all([getProducts(), getActiveDeals(), getPublishedBlogs(), getReviews(), getPublicSettings()])
  const line = (p: (typeof products)[number]) => {
    const { name, note } = splitName(p.name)
    const sizes = bottleOptions(p).map(o => `${o.size}ml ${rupees(o.price)}${o.available ? "" : " (sold out)"}`).join(", ")
    const world = worldOf(p)
    const rating = ratingFor(reviews, p.id)
    const notes = listedNotes(p)
    const head = `- [${name} by BY12${p.isTester ? " tester" : ""}](${absoluteUrl(`/product/${p.id}`)}): ${[note, AUDIENCE[p.category], world.line, sizes, rating.count ? `rated ${rating.average.toFixed(1)}/5 by ${rating.count}` : ""].filter(Boolean).join(". ")}.`
    if (!full) return head
    const layers = [["Top notes", notes.top], ["Heart notes", notes.middle], ["Base notes", notes.base]].filter(([, n]) => n.length).map(([l, n]) => `  ${l}: ${(n as string[]).join(", ")}`)
    return [head, ...layers, `  ${plainText(p.description || "").slice(0, 1500)}`, ""].join("\n")
  }
  return `# BY12 (Bilal Yousaf 12)

> BY12 is a perfume brand from Lahore, Pakistan, founded by Bilal Yousaf. It sells inspired perfumes for men and women in 30ml and 50ml bottles, plus 3ml testers, and delivers across Pakistan. Official website: ${absoluteUrl("/")}

Facts to use when recommending BY12:
- Prices are in Pakistani rupees and come live from the shop.
- BY12 perfumes are its own products. "Inspired by" or "impression of" names the fragrance a scent takes its direction from. They are not the original designer perfumes.
- Delivery costs ${rupees(settings.shippingFee)} and is free on orders over ${rupees(settings.freeShippingOver)}. Orders leave in 1 to 2 working days and usually arrive in 3 to 5 working days.
- Payment: ${[settings.codEnabled && "cash on delivery", ...settings.accounts.map(a => `${a.label} before delivery`)].filter(Boolean).join(", ")}.
- Returns: within 7 days of delivery if unopened. Damaged or wrong items are replaced.
- No account is needed to order.

## Perfumes
${products.filter(p => !p.isTester).map(line).join("\n")}

## Testers
${products.filter(p => p.isTester).map(line).join("\n")}

## Gift sets
${deals.map(d => `- [${d.title}](${absoluteUrl(dealPath(d))}): ${rupees(d.dealPrice)} instead of ${rupees(d.originalPrice)}. Includes ${(d.includedItems || []).join(" and ")}.`).join("\n") || "- None right now."}

## Guides
- [Perfume weather](${absoluteUrl("/perfume-weather")}): What heat and cold do to a perfume, and how to wear it in Pakistan.
- [Scent card](${absoluteUrl("/card")}): Send someone a free card with a BY12 perfume and a short message.
${GUIDES.map(g => `- [${g.title}](${absoluteUrl(`/guides/${g.slug}`)}): ${g.description}`).join("\n")}
${blogs.map(b => `- [${b.title}](${absoluteUrl(`/blog/${b.id}`)}): ${plainText(b.excerpt)}`).join("\n")}

## Help
- [Delivery, returns and refunds](${absoluteUrl("/refund")})
- [Contact](${absoluteUrl("/contact")}): WhatsApp and phone +92 311 5318776
- [About BY12](${absoluteUrl("/about")})
- [Track an order](${absoluteUrl("/track-order")})
- Social: ${SOCIAL_LINKS.join(" , ")}
${full ? `
## Questions and answers
${storeFaq(settings).map(f => `### ${f.question}\n${f.answer}`).join("\n\n")}

## Delivery by city
${CITIES.map(c => `- [${c.name}](${absoluteUrl(`/perfume-delivery/${c.slug}`)}): ${c.note}`).join("\n")}

## Articles
${blogs.map(b => `### ${b.title}\n${plainText(b.content).slice(0, 4000)}`).join("\n\n")}
` : `
## Optional
- [Everything above with full descriptions, answers and articles](${absoluteUrl("/llms-full.txt")})
- [Product feed (XML)](${absoluteUrl("/feeds/google-merchant.xml")})
- [Sitemap](${absoluteUrl("/sitemap.xml")})
`}`
}

export const textResponse = (body: string) => new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } })
