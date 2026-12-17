"use client"

import { useEffect, useRef } from "react"
import { getReferral, markReferralTried } from "@/lib/referral"

type Validate = (code: string, cartTotal: number, email?: string) => Promise<{ valid: boolean; discountAmount?: number; error?: string }>

// Applies a remembered referral/influencer code once, when the cart has items and no coupon yet.
export function useReferralAutoApply(opts: {
  ready: boolean
  itemCount: number
  total: number
  appliedCoupon: string | null
  email?: string
  validateCoupon: Validate
  applyDiscount: (code: string, amount: number) => void
  onApplied?: (code: string, amount: number) => void
}) {
  const busy = useRef(false)
  const { ready, itemCount, total, appliedCoupon, email, validateCoupon, applyDiscount, onApplied } = opts
  useEffect(() => {
    if (!ready || busy.current || appliedCoupon || itemCount === 0) return
    const ref = getReferral()
    if (!ref || ref.tried) return
    busy.current = true
    validateCoupon(ref.code, total, email)
      .then((r) => {
        if (r.valid && r.discountAmount !== undefined) {
          applyDiscount(ref.code, r.discountAmount)
          onApplied?.(ref.code, r.discountAmount)
        }
      })
      .catch(() => {})
      .finally(() => { markReferralTried(); busy.current = false })
  }, [ready, itemCount, total, appliedCoupon, email, validateCoupon, applyDiscount, onApplied])
}
