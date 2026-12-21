import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Become a Perfume Tester | BY12 – Bilal Yousaf 12",
  description: "Join the BY12 tester program, try new Bilal Yousaf 12 fragrances first and share your feedback.",
  path: "/tester-request",
})

export default function TesterRequestLayout({ children }: { children: React.ReactNode }) {
  return children
}
