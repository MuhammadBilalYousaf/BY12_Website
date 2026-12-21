import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Buy Perfumes Online in Pakistan | BY12",
  description: "Shop BY12 inspired perfumes for men and women in Pakistan. Compare bottle sizes, prices and samples.",
  path: "/shop",
})

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
