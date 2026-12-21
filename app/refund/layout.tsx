import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Refund & Return Policy | BY12 – Bilal Yousaf 12",
  description: "7-day return policy and refund process for unopened BY12 (Bilal Yousaf 12) perfumes in Pakistan.",
  path: "/refund",
})

export default function RefundLayout({ children }: { children: React.ReactNode }) {
  return children
}
