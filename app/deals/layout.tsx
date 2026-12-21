import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Perfume Deals & Bundles | BY12 – Bilal Yousaf 12",
  description: "Current BY12 perfume deals and bundles in Pakistan, with Cash on Delivery from the official Bilal Yousaf 12 store.",
  path: "/deals",
})

export default function DealsLayout({ children }: { children: React.ReactNode }) {
  return children
}
