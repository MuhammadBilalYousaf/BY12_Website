import type { Metadata } from "next"
import type { Deal } from "@/lib/types"
import { toSlug } from "@/lib/utils"

export const SITE_URL = "https://www.bilalyousaf12.store"
export const SITE_NAME = "BY12"
export const BRAND_ALT_NAMES = ["Bilal Yousaf 12", "Bilal Yousaf", "BY 12", "Bilal Yousaf12", "Bilal Yusuf 12", "Bilal Yusuf", "BY12 Perfumes"]
export const SOCIAL_LINKS = [
  "https://web.facebook.com/profile.php?id=61586869565572",
  "https://www.instagram.com/bilalyousaf12.pk/",
  "https://www.tiktok.com/@bilalyousaf12.pk",
]
/** The picture people see when a page is shared and has none of its own. */
export const SHARE_IMAGE = "/brand/share-home.jpg"
export const CATEGORIES = ["Men", "Women", "Unisex"] as const

export function absoluteUrl(path = "/") {
  return new URL(path, `${SITE_URL}/`).href
}

export function plainText(value = "") {
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()
}

export function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c")
}

export function isoDate(value: any): string | undefined {
  if (!value) return undefined
  const date = value.toDate ? value.toDate() : new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

export function categoryPath(category: string) {
  return CATEGORIES.some(item => item === category) ? `/shop/${category.toLowerCase()}` : "/shop"
}

export function dealPath(deal: Pick<Deal, "id" | "title">) {
  return `/deals/${toSlug(deal.title) || deal.id}`
}

export function pageMetadata({ title, description, path, image, type = "website", noindex = false }: {
  title: string; description: string; path: string; image?: string; type?: "website" | "article"; noindex?: boolean
}): Metadata {
  const fullTitle = /\bBY12\b/i.test(title) ? title : `${title} | ${SITE_NAME}`
  const picture = image || SHARE_IMAGE
  // WhatsApp and Facebook show a large picture at once when they are told its size.
  const images = [{ url: absoluteUrl(picture), alt: title, ...(picture.startsWith("/brand/share-") ? { width: 1200, height: 630, type: "image/jpeg" } : {}) }]
  return {
    title: { absolute: fullTitle },
    applicationName: SITE_NAME,
    description: plainText(description).slice(0, 170),
    alternates: { canonical: absoluteUrl(path) },
    ...(noindex ? { robots: { index: false, follow: true, googleBot: { index: false, follow: true } } } : {}),
    openGraph: { title: fullTitle, description: plainText(description).slice(0, 170), type, url: absoluteUrl(path), siteName: SITE_NAME, locale: "en_PK", images },
    twitter: { card: "summary_large_image", title: fullTitle, description: plainText(description).slice(0, 170), images: images.map(item => item.url) },
  }
}
