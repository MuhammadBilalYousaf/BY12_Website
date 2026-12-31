"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { OFFER_ENDS_AT, OFFER_PERCENT } from "@/lib/new-year-offer"

export default function NewYearBanner() {
  const pathname = usePathname()
  // Set after mount, so prerendered pages never show an ended offer
  const [left, setLeft] = useState(0)

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, OFFER_ENDS_AT - Date.now()))
    tick()
    if (Date.now() >= OFFER_ENDS_AT) return
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])

  if (left <= 0 || pathname.startsWith("/admin")) return null
  const seconds = Math.floor(left / 1000)
  const pad = (value: number) => String(value).padStart(2, "0")

  return (
    <Link href="/shop" className="block bg-accent px-4 py-2 text-center text-sm font-semibold text-slate-900">
      New Year Offer: {OFFER_PERCENT}% OFF all 30ml &amp; 50ml perfumes.{" "}
      <span className="whitespace-nowrap">
        Ends in <span className="tabular-nums">{pad(Math.floor(seconds / 3600))}:{pad(Math.floor(seconds / 60) % 60)}:{pad(seconds % 60)}</span>
      </span>
    </Link>
  )
}
