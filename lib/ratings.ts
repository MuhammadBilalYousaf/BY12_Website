import type { PublicReview } from "@/lib/catalog"

export function ratingFor(reviews: PublicReview[], productId: string) {
  const own = reviews.filter(r => r.productId === productId)
  return { count: own.length, average: own.length ? own.reduce((n, r) => n + r.rating, 0) / own.length : 0 }
}
