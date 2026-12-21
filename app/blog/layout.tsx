import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Perfume Blog by BY12 – Bilal Yousaf 12",
  description: "Fragrance tips, scent guides and perfume news from BY12, the perfume brand by Bilal Yousaf in Pakistan.",
  path: "/blog",
})

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children
}
