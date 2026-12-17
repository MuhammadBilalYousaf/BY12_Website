import { getProducts } from "@/lib/catalog"
import { absoluteUrl, plainText, SITE_NAME } from "@/lib/seo"
import { calculateSalePrice } from "@/lib/product-pricing"
import type { Product } from "@/lib/types"

// Google Merchant Center product feed (RSS 2.0 + g: namespace).
// Add this URL in Merchant Center > Products > Feeds as a scheduled fetch:
//   https://www.bilalyousaf12.store/feeds/google-merchant.xml
export const dynamic = "force-dynamic"

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;")
const money = (n: number) => `${Math.round(n).toFixed(2)} PKR`
const img = (u?: string) => (u ? absoluteUrl(u) : "")
const clean = (list: (string | undefined)[]) =>
  [...new Set(list.filter((x): x is string => typeof x === "string" && x.trim().length > 0))]

// Google taxonomy 479 = Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne
const CATEGORY_ID = "479"

// Google Shopping disapproves listings that reference other brands ("inspired by X",
// "impression of Y"), so the feed uses BY12-only titles and drops those sentences.
const OTHER_BRAND = /inspir|impression|gucci|\bflora\b|khamrah|qahwa|lattafa|dupe|clone|designer/i
function feedName(p: Product) {
  const base = p.name.split(/\s+[-–—]\s+/)[0].trim() || p.name
  const style = p.category === "Men" ? "Perfume for Men" : p.category === "Women" ? "Perfume for Women" : "Unisex Perfume"
  return `${base} by BY12 - ${style}`
}
function feedDescription(p: Product) {
  const sentences = plainText(p.description || "").split(/(?<=[.!?])\s+/)
  const kept = sentences.filter((x) => !OTHER_BRAND.test(x)).join(" ").trim()
  return (kept || `${feedName(p)}. Cash on delivery across Pakistan.`).slice(0, 4900)
}

function gender(category: string) {
  const c = category.toLowerCase()
  if (c === "men") return "male"
  if (c === "women") return "female"
  return "unisex"
}

type Item = {
  id: string; groupId?: string; title: string; description: string; link: string
  images: string[]; inStock: boolean; price: number; salePrice?: number; size?: string
  gender: string; productType: string
}

function itemsFor(p: Product): Item[] {
  const link = absoluteUrl(`/product/${p.id}`)
  const description = feedDescription(p)
  const name = feedName(p)
  const baseImages = clean([p.imageUrl, ...(p.images || [])])
  const g = gender(p.category || "")

  if (p.isTester) {
    const size = p.testerSize || p.size || 3
    return [{
      id: p.id, title: `${p.name.split(/\s+[-–—]\s+/)[0].trim()} by BY12 - ${size}ml Perfume Tester`.slice(0, 150), description, link,
      images: baseImages, inStock: (p.testerQuantity || 0) > 0, price: p.price,
      size: `${size} ml`, gender: g, productType: "Perfume > Testers",
    }]
  }

  const variants = p.sizeVariants || []
  if (variants.length === 0) {
    const onSale = p.onSale && p.salePrice && p.salePrice < p.price
    return [{
      id: p.id, title: name.slice(0, 150), description, link, images: baseImages,
      inStock: p.inStock ?? (p.stock || 0) > 0, price: p.price, salePrice: onSale ? p.salePrice : undefined,
      size: p.size ? `${p.size} ml` : undefined, gender: g, productType: `Perfume > ${p.category || "Unisex"}`,
    }]
  }

  return variants.map((v) => {
    const sale = v.onSale ? calculateSalePrice(v.price, v.saleType, v.saleValue) : v.price
    return {
      id: `${p.id}-${v.size}ml`,
      groupId: variants.length > 1 ? p.id : undefined,
      title: `${name} - ${v.size}ml`.slice(0, 150),
      description,
      link: `${link}?size=${v.size}`,
      images: clean([...(v.images || []), ...baseImages]),
      inStock: v.stock > 0,
      price: v.price,
      salePrice: sale < v.price ? sale : undefined,
      size: `${v.size} ml`,
      gender: g,
      productType: `Perfume > ${p.category || "Unisex"}`,
    }
  })
}

function itemXml(it: Item, brand: string) {
  const [main, ...more] = it.images
  return [
    "<item>",
    `<g:id>${esc(it.id)}</g:id>`,
    it.groupId ? `<g:item_group_id>${esc(it.groupId)}</g:item_group_id>` : "",
    `<title>${esc(it.title)}</title>`,
    `<description>${esc(it.description)}</description>`,
    `<link>${esc(it.link)}</link>`,
    main ? `<g:image_link>${esc(img(main))}</g:image_link>` : "",
    ...more.slice(0, 10).map((u) => `<g:additional_image_link>${esc(img(u))}</g:additional_image_link>`),
    `<g:availability>${it.inStock ? "in_stock" : "out_of_stock"}</g:availability>`,
    `<g:price>${money(it.price)}</g:price>`,
    it.salePrice ? `<g:sale_price>${money(it.salePrice)}</g:sale_price>` : "",
    `<g:condition>new</g:condition>`,
    `<g:brand>${esc(brand || "BY12")}</g:brand>`,
    `<g:identifier_exists>no</g:identifier_exists>`,
    `<g:google_product_category>${CATEGORY_ID}</g:google_product_category>`,
    `<g:product_type>${esc(it.productType)}</g:product_type>`,
    it.size ? `<g:size>${esc(it.size)}</g:size>` : "",
    `<g:gender>${it.gender}</g:gender>`,
    `<g:age_group>adult</g:age_group>`,
    "</item>",
  ].filter(Boolean).join("")
}

export async function GET() {
  const products = await getProducts()
  const items = products
    .filter((p) => p.status !== "Out of Stock" || (p.sizeVariants?.length ?? 0) > 0)
    .flatMap((p) => itemsFor(p).map((it) => itemXml(it, p.brand)))

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>${esc(SITE_NAME)}</title><link>${absoluteUrl("/")}</link><description>${esc(SITE_NAME)} product feed</description>
${items.join("\n")}
</channel></rss>`

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  })
}
