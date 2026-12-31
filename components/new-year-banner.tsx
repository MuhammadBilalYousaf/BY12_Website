"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { OFFER_ENDS_AT, OFFER_ENDS_LABEL, OFFER_PERCENT } from "@/lib/new-year-offer"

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

  const countdown = `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`

  // Two identical halves, so the right-to-left loop has no visible jump
  const half = (key: string) => (
    <span key={key} className="flex">
      {[0, 1, 2, 3].map((copy) => (
        <span key={copy} className="home-marquee-text">
          🎉 New Year Offer: {OFFER_PERCENT}% OFF all 30ml &amp; 50ml perfumes • Valid till {OFFER_ENDS_LABEL} • Ends in{" "}
          <span className="tabular-nums">{countdown}</span> •
        </span>
      ))}
    </span>
  )

  return (
    <Link
      href="/shop"
      aria-label={`New Year Offer: ${OFFER_PERCENT}% off all 30ml and 50ml perfumes, valid till ${OFFER_ENDS_LABEL}`}
      className="block w-full overflow-hidden bg-red-700 py-2 text-white"
    >
      <span className="home-marquee-track" style={{ animationDuration: "60s" }} aria-hidden="true">
        {half("a")}
        {half("b")}
      </span>
    </Link>
  )
}
