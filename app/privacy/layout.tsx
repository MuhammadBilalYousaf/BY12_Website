import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy | BY12 – Bilal Yousaf 12",
  description: "How BY12 (Bilal Yousaf 12) collects, uses and protects your personal information.",
  path: "/privacy",
})

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children
}
