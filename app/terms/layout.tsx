import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Terms of Service | BY12 – Bilal Yousaf 12",
  description: "Terms for orders, payments, shipping and returns at BY12 (Bilal Yousaf 12) perfumes, Pakistan.",
  path: "/terms",
})

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children
}
