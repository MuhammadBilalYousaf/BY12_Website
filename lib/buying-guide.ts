import type { Product } from "@/lib/types"
import { variantPrice } from "@/lib/product-pricing"

export const GUIDES = [
  {
    slug: "coffeeno-vs-ravla",
    title: "Coffeeno vs Ravla: Compare BY12 Perfumes in Pakistan",
    description: "Compare Coffeeno and Ravla by BY12: their inspiration references, listed scent profiles, current bottle sizes, prices and available testers in Pakistan.",
  },
  {
    slug: "30ml-vs-50ml-perfume",
    title: "30ml vs 50ml Perfume: Compare BY12 Sizes and Prices",
    description: "Compare BY12 bottle sizes using current prices, price per ml and availability. Choose a 30ml or 50ml fragrance for your budget and routine.",
  },
  {
    slug: "inspired-perfumes-pakistan",
    title: "Inspired Perfumes in Pakistan: A Guide to Choosing BY12",
    description: "Understand what inspired means at BY12, how to read a product page and how to choose a size or available sample before ordering in Pakistan.",
  },
  {
    slug: "how-to-make-perfume-last-longer",
    title: "How to Make Perfume Last Longer: 9 Simple Tips",
    description: "Practical tips to make your perfume last longer on skin and clothes: where to spray, moisturising, storage and how many sprays to use.",
  },
  {
    slug: "perfume-gift-guide-pakistan",
    title: "Perfume Gift Guide: How to Choose a Perfume as a Gift in Pakistan",
    seoTitle: "Perfume Gift Guide for Pakistan: How to Choose",
    description: "How to choose a perfume gift for him or her in Pakistan: picking a scent style, size, budget, samples and delivery before Eid, weddings or birthdays.",
  },
  {
    slug: "order-perfume-online-pakistan",
    title: "How to Order Perfume Online in Pakistan with Cash on Delivery",
    seoTitle: "Order Perfume Online in Pakistan, Cash on Delivery",
    description: "A step-by-step guide to ordering BY12 perfume online in Pakistan: choosing a size, Cash on Delivery, delivery charges, tracking and returns.",
  },
] as const

export function bottleOptions(product: Product) {
  if (product.isTester) {
    const size = product.testerSize || product.size
    return size && size > 0 ? [{ size, price: product.price, perMl: product.price / size, available: (product.testerQuantity || 0) > 0 }] : []
  }
  if (product.sizeVariants?.length) {
    return product.sizeVariants.filter(variant => Number.isFinite(variant.size) && variant.size > 0 && Number.isFinite(variant.price) && variant.price >= 0)
      .map(variant => { const price = variantPrice(variant); return { size: variant.size, price, perMl: price / variant.size, available: variant.stock > 0 } })
      .sort((a, b) => a.size - b.size)
  }
  return product.size && product.size > 0 ? [{ size: product.size, price: product.price, perMl: product.price / product.size, available: product.inStock ?? (product.stock || 0) > 0 }] : []
}

function fragranceName(name: string) {
  return name.split(/\s[-–—]\s/)[0].trim().toLowerCase()
}

export function matchingTesters(product: Product, products: Product[]) {
  if (product.isTester) return []
  return products.filter(item => item.isTester && fragranceName(item.name) === fragranceName(product.name))
}

export function listedNotes(product: Pick<Product, "fragranceNotes">) {
  const clean = (values?: string[]) => [...new Set((values || []).filter(value => typeof value === "string").map(value => value.trim()).filter(Boolean))]
  return { top: clean(product.fragranceNotes?.top), middle: clean(product.fragranceNotes?.middle), base: clean(product.fragranceNotes?.base) }
}

export function money(value: number) {
  return `Rs ${Math.round(value).toLocaleString("en-PK")}`
}
