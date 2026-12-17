"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { captureReferralFromUrl } from "@/lib/referral"

export default function ReferralCapture() {
  const pathname = usePathname()
  useEffect(() => { captureReferralFromUrl() }, [pathname])
  return null
}
