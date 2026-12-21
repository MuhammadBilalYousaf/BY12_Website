import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Contact BY12 – Bilal Yousaf 12 Perfumes",
  description: "Contact BY12 (Bilal Yousaf 12) for orders, perfume advice and support in Pakistan by WhatsApp, phone or email.",
  path: "/contact",
})

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children
}
