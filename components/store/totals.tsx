"use client"

import { useEffect, useState } from "react"
import type { Quote } from "@/lib/server/orders"
import { useCart } from "@/lib/contexts"
import { getReferral, markReferralTried } from "@/lib/referral"
import { rupees } from "@/lib/world"

export function Totals({ q }: { q: Pick<Quote, "subtotal" | "discount" | "advanceDiscount" | "shipping" | "total"> & { couponCode?: string | null } }) {
  const row = "flex justify-between gap-4 py-1"
  return (
    <dl>
      <div className={row}><dt>Subtotal</dt><dd>{rupees(q.subtotal)}</dd></div>
      {q.discount > 0 && <div className={row}><dt>Discount{q.couponCode && ` (${q.couponCode})`}</dt><dd>−{rupees(q.discount)}</dd></div>}
      {q.advanceDiscount > 0 && <div className={row}><dt>Paying in advance</dt><dd>−{rupees(q.advanceDiscount)}</dd></div>}
      <div className={row}><dt>Delivery</dt><dd>{q.shipping ? rupees(q.shipping) : "Free"}</dd></div>
      <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-3"><dt className="font-semibold">Total</dt><dd className="text-2xl font-bold">{rupees(q.total)}</dd></div>
    </dl>
  )
}

/** A code from an influencer link is tried once. If it does not apply, it goes away quietly. */
export function CouponBox({ quote }: { quote: Quote | null }) {
  const { couponCode, setCouponCode, items } = useCart()
  const [text, setText] = useState("")
  const [error, setError] = useState("")
  const [auto, setAuto] = useState(false)
  useEffect(() => {
    const ref = getReferral()
    if (!items.length || couponCode || !ref || ref.tried) return
    markReferralTried(); setAuto(true); setCouponCode(ref.code)
  }, [items.length, couponCode, setCouponCode])
  useEffect(() => {
    if (!quote?.couponError || !couponCode) return
    if (!auto) setError(quote.couponError)
    setText(auto ? "" : couponCode); setAuto(false); setCouponCode(null)
  }, [quote, couponCode, auto, setCouponCode])
  const apply = () => { const code = text.trim().toUpperCase(); if (code) { setError(""); setCouponCode(code) } }
  if (quote?.couponCode && couponCode) return <p role="status" className="flex items-center justify-between gap-3 bg-green-soft px-4 py-1.5"><span><strong>{quote.couponCode}</strong> applied</span><button type="button" className="link min-h-11" onClick={() => { setCouponCode(null); setText("") }}>Remove</button></p>
  return (
    <div>
      <label htmlFor="coupon" className="label">Discount code</label>
      <div className="flex gap-2">
        <input id="coupon" value={text} autoCapitalize="characters" autoComplete="off" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); apply() } }} className="field min-w-0 flex-1 uppercase" aria-invalid={!!error} aria-describedby={error ? "coupon-error" : undefined} />
        <button type="button" className="btn btn-line shrink-0" onClick={apply} disabled={!text.trim() || !!couponCode}>{couponCode ? "Checking…" : "Apply"}</button>
      </div>
      {error && <p id="coupon-error" role="alert" className="error">{error}</p>}
    </div>
  )
}
