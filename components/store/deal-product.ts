import type { Deal, Product } from "@/lib/types"

/** "Ravla by BY12 - 50ml" and "50ml & 30ml" become bottles we can show. */
export function bottlesIn(deal: Deal, products: Product[]) {
  return (deal.includedItems || []).flatMap(text => {
    const product = products.find(p => !p.isTester && text.toLowerCase().includes(p.name.split(/\s/)[0].toLowerCase()))
    return product ? [...text.matchAll(/(\d+)\s*ml/gi)].map(m => ({ product, size: Number(m[1]), cutout: product.media?.[m[1]]?.cutout || "" })) : []
  })
}

export const shortTitle = (title: string) => title.split(/\s[-–—]\s/)[0].trim()

export function dealAsProduct(deal: Deal): Product {
  return { id: `deal-${deal.id}`, dealId: deal.id, isDeal: true, name: deal.title, brand: "BY12", category: "Gift sets", price: deal.dealPrice, imageUrl: deal.cover || deal.imageUrl, includedItems: deal.includedItems }
}
