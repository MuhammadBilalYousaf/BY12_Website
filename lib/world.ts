import type { Product } from "@/lib/types"

export const TONES = ["rose", "caramel", "amber", "green", "blue"] as const
export type Tone = (typeof TONES)[number]

// Words come from each perfume's own description. Anything typed in the admin panel wins.
const KNOWN: [RegExp, { tone: Tone; line: string; feel: string; moment: string; chapters: [string, string][] }][] = [
  [/coffeeno/i, { tone: "caramel", line: "Warm coffee, sweet dates and soft spice", feel: "Cosy and sweet", moment: "Cool evenings and long dinners", chapters: [["Warm coffee", "Dark and roasted, like the first cup of the evening."], ["Sweet dates", "Soft, deep and sticky sweet."], ["Gentle spice", "A quiet warmth underneath it all."]] }],
  [/ravla/i, { tone: "rose", line: "Peony, mandarin, osmanthus and rose", feel: "Bright and floral", moment: "Mornings, work and daytime plans", chapters: [["Peony and rose", "A garden just after it has been watered."], ["Mandarin", "Bright and juicy, like peeling one in the winter sun."], ["Osmanthus", "A small flower with a soft, fruity sweetness."]] }],
  [/signature/i, { tone: "amber", line: "Like stepping into the sun after a long winter", feel: "Warm and easy", moment: "Any day, anyone", chapters: [["Winter ends", "A long, cold season, and then one warm morning."], ["The sun comes out", "Golden light on the rooftops of old Lahore."], ["You step outside", "Warm, easy and made for anyone."]] }],
]

export function worldOf(product: Pick<Product, "name" | "category" | "tone" | "fragranceLine">) {
  const known = KNOWN.find(([name]) => name.test(product.name))?.[1]
  const fallback: Tone = product.category === "Women" ? "rose" : product.category === "Men" ? "caramel" : "amber"
  const tone = TONES.find(t => t === product.tone) || known?.tone || fallback
  return { tone, line: product.fragranceLine?.trim() || known?.line || "", feel: known?.feel || "", moment: known?.moment || "", chapters: known?.chapters || [] }
}

/** "Ravla - Inspired by Gucci Flora" becomes name "Ravla" and note "Inspired by Gucci Flora". */
export function splitName(name: string) {
  const [first, ...rest] = name.split(/\s[-–—]\s/)
  return { name: first.trim().replace(/\s+by\s+BY12$/i, ""), note: rest.join(", ").trim() }
}

/** The perfumes that have a 3D bottle, a room and a scene of their own. */
export const bottleName = (name: string) => (["coffeeno", "ravla", "signature"] as const).find(b => name.toLowerCase().startsWith(b)) || null

export const AUDIENCE: Record<string, string> = { Men: "For men", Women: "For women", Unisex: "For everyone" }

const list = (values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => !!v))]

/** All photos of one size: the new website photos first, older uploads only when there are none. */
export function photosFor(product: Product, size?: number) {
  const media = product.media?.[String(size)]
  if (media) {
    const photos = list([media.scene, media.box, ...(media.gallery || [])])
    if (photos.length) return photos
  }
  const variant = product.sizeVariants?.find(v => v.size === size)
  const own = list(variant?.images || [])
  return own.length ? own : list([product.imageUrl, ...(product.images || [])])
}

export function cutoutFor(product: Product, size?: number) {
  return product.media?.[String(size)]?.cutout || ""
}

export const mainPhoto = (product: Product, size?: number) => photosFor(product, size)[0] || ""

export const rupees = (value: number) => `Rs ${Math.round(value || 0).toLocaleString("en-PK")}`
