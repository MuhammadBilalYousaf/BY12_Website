import "server-only"
import { cache } from "react"
import { adminDb } from "@/lib/firebase-admin"
import type { Product, BlogPost, Deal } from "@/lib/types"
import { isoDate } from "@/lib/seo"
import { unstable_cache } from "next/cache"

// Only public catalog fields cross the server/client boundary. No account or order data.
const productFields = ["name", "brand", "category", "price", "originalPrice", "onSale", "salePrice", "salePercentage", "size", "sizeVariants", "description", "imageUrl", "images", "modelUrl", "modelSize", "rating", "reviews", "stock", "inStock", "featured", "status", "isTester", "testerQuantity", "testerSize", "metaTitle", "metaDescription", "ogTitle", "ogDescription", "keywords", "altText", "fragranceLine", "fragranceNotes", "fragranceIngredients", "media", "tone", "createdAt", "updatedAt"]
const blogFields = ["title", "excerpt", "content", "author", "authorBio", "authorImage", "readTime", "category", "imageUrl", "featured", "tags", "status", "createdAt", "updatedAt", "publishedAt", "metaTitle", "metaDescription"]
const dealFields = ["title", "description", "includedItems", "imageUrl", "cover", "images", "originalPrice", "dealPrice", "badge", "productId", "endDate", "isActive", "featured", "metaTitle", "metaDescription", "keywords", "altText", "createdAt", "updatedAt"]

function db() {
  if (!adminDb) throw new Error("Server catalog is unavailable. Check Firebase Admin configuration.")
  return adminDb
}

function serializable(value: any): any {
  if (value === undefined) return undefined
  if (value === null || typeof value !== "object") return value
  if (value.toDate || value instanceof Date) return isoDate(value)
  if (Array.isArray(value)) return value.map(serializable)
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, serializable(v)]))
}

function publicRecord<T>(id: string, data: Record<string, any>, fields: string[]): T {
  return { ...Object.fromEntries(fields.filter(key => data[key] !== undefined).map(key => [key, serializable(data[key])])), id } as T
}

function normalizeProduct(id: string, data: Record<string, any>): Product {
  const product = publicRecord<Product>(id, data, productFields)
  product.inStock = product.isTester ? (product.testerQuantity || 0) > 0 : product.sizeVariants?.length
    ? product.sizeVariants.some(variant => variant.stock > 0) : product.inStock ?? (product.stock || 0) > 0
  return product
}

// Pages are static. These reads happen at build time and again only when the admin panel
// saves something (revalidateTag), so shoppers never cost a database read.
const loadProducts = unstable_cache(async (): Promise<Product[]> => {
  const snapshot = await db().collection("products").get()
  return snapshot.docs.map(doc => normalizeProduct(doc.id, doc.data())).sort(newestFirst)
}, ["catalog-products"], { tags: ["catalog"], revalidate: false })

export const getProducts = cache(loadProducts)

export const getProduct = cache(async (id: string): Promise<Product | null> => (await getProducts()).find(product => product.id === id) || null)

const loadBlogs = unstable_cache(async (): Promise<BlogPost[]> => {
  const snapshot = await db().collection("blogs").where("status", "==", "published").get()
  return snapshot.docs.map(doc => publicRecord<BlogPost>(doc.id, doc.data(), blogFields)).sort(newestFirst)
}, ["catalog-blogs"], { tags: ["blogs"], revalidate: false })

export const getPublishedBlogs = cache(loadBlogs)

export const getPublishedBlog = cache(async (id: string): Promise<BlogPost | null> => (await getPublishedBlogs()).find(post => post.id === id) || null)

export function isActiveDeal(deal: Deal) {
  return deal.isActive && (!deal.endDate || new Date(isoDate(deal.endDate) || 0).getTime() >= Date.now())
}

const loadDeals = unstable_cache(async (): Promise<Deal[]> => {
  const snapshot = await db().collection("deals").where("isActive", "==", true).get()
  return snapshot.docs.map(doc => publicRecord<Deal>(doc.id, doc.data(), dealFields)).sort(newestFirst)
}, ["catalog-deals"], { tags: ["deals"], revalidate: false })

export const getActiveDeals = cache(async (): Promise<Deal[]> => (await loadDeals()).filter(isActiveDeal))

export interface PublicReview { id: string; productId: string; productName: string; name: string; rating: number; comment: string; images: string[]; reply: string; verified: boolean; createdAt?: string }

// Emails and order numbers stay on the server.
function publicReview(id: string, x: Record<string, any>): PublicReview {
  return {
    id, productId: x.productId || "", productName: x.productName || "", name: x.name || "Customer", rating: Math.min(5, Math.max(1, Number(x.rating) || 5)), comment: x.comment || "",
    images: (Array.isArray(x.images) ? x.images : []).filter((u: unknown) => typeof u === "string" && u.startsWith("https://")).slice(0, 4),
    reply: x.adminResponse || "", verified: !!(x.isVerifiedPurchase || x.verifiedPurchase), createdAt: isoDate(x.createdAt),
  }
}

const loadReviews = unstable_cache(async () => {
  const [reviews, testimonials] = await Promise.all([
    db().collection("productReviews").where("isApproved", "==", true).get(),
    db().collection("testimonials").where("isApproved", "==", true).get(),
  ])
  return {
    reviews: reviews.docs.map(doc => publicReview(doc.id, doc.data())).sort(newestFirst),
    testimonials: testimonials.docs.map(doc => ({ featured: !!doc.data().isFeatured, ...publicReview(doc.id, doc.data()) })).sort((a, b) => Number(b.featured) - Number(a.featured)),
  }
}, ["catalog-reviews"], { tags: ["reviews"], revalidate: false })

export const getReviews = cache(loadReviews)

function newestFirst(a: { createdAt?: any }, b: { createdAt?: any }) {
  return new Date(isoDate(b.createdAt) || 0).getTime() - new Date(isoDate(a.createdAt) || 0).getTime()
}
