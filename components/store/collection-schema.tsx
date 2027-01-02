import type { Product } from "@/lib/types"
import { absoluteUrl, jsonLd } from "@/lib/seo"

export default function CollectionSchema({ name, path, products }: { name: string; path: string; products: Product[] }) {
  if (!products.length) return null
  const data = { "@context": "https://schema.org", "@type": "CollectionPage", name, url: absoluteUrl(path), mainEntity: { "@type": "ItemList", numberOfItems: products.length, itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/product/${p.id}`), name: p.name })) } }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
}
