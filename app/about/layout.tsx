import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "About BY12 – Bilal Yousaf 12 Perfumes",
  description: "BY12 (Bilal Yousaf 12) is the perfume brand by Bilal Yousaf from Lahore, Pakistan, making inspired fragrances for men and women.",
  path: "/about",
})

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children
}
