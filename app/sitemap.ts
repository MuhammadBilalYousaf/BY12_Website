import type { MetadataRoute } from "next"
import { getProducts, getPublishedBlogs, getActiveDeals } from "@/lib/catalog"
import { absoluteUrl, categoryPath, dealPath, isoDate, CATEGORIES } from "@/lib/seo"
import { GUIDES } from "@/lib/buying-guide"
import { CITIES } from "@/lib/cities"
import { photosFor } from "@/lib/world"

const PAGE_PICTURES: Record<string, string[]> = {
  "/": ["world-signature-2048", "world-ravla-2048", "world-coffeeno-2048", "life-signature-1000", "life-ravla-1000", "life-coffeeno-1000"],
  "/shop": ["head-corridor-1408"], "/guides": ["head-attar-1408"], "/blog": ["head-market-1408"],
}

// Built with the site, and again when the admin panel saves something.
export const dynamic = "force-static"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Backend failures must not silently publish an incomplete sitemap.
  const [products, blogs, deals] = await Promise.all([getProducts(), getPublishedBlogs(), getActiveDeals()])
  const staticPaths = ["/", "/shop", "/blog", "/guides", "/perfume-weather", "/card", ...GUIDES.map(guide => `/guides/${guide.slug}`), "/deals", "/testers", "/about", "/contact", "/tester-request", "/privacy", "/terms", "/refund", ...CITIES.map(city => `/perfume-delivery/${city.slug}`)]
  const dated = (url: string, value: any, images: string[] = []) => {
    const modified = isoDate(value)
    return { url: absoluteUrl(url), ...(modified ? { lastModified: modified } : {}), ...(images.length ? { images: images.map(i => absoluteUrl(i).replace(/&/g, "&amp;")) } : {}) }
  }
  const entries: MetadataRoute.Sitemap = [
    ...staticPaths.map(url => ({ url: absoluteUrl(url), ...(PAGE_PICTURES[url] ? { images: PAGE_PICTURES[url].map(i => absoluteUrl(`/brand/${i}.webp`)) } : {}) })),
    ...CATEGORIES.filter(category => products.some(product => !product.isTester && product.category === category)).map(category => ({ url: absoluteUrl(categoryPath(category)) })),
    ...products.map(product => dated("/product/" + product.id, product.updatedAt || product.createdAt, [...new Set((product.sizeVariants?.length && !product.isTester ? product.sizeVariants.map(v => v.size) : [product.size]).flatMap(size => photosFor(product, size)))].slice(0, 10))),
    ...blogs.map(blog => dated("/blog/" + blog.id, blog.updatedAt || blog.createdAt)),
    ...deals.map(deal => dated(dealPath(deal), deal.updatedAt || deal.createdAt, [deal.cover || deal.imageUrl].filter(Boolean))),
  ]
  return [...new Map(entries.map(entry => [entry.url, entry])).values()]
}
