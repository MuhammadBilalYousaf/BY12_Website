"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { X } from "lucide-react"
import { useCart } from "@/lib/contexts"
import { rupees } from "@/lib/world"
import LineItem, { lineKey } from "@/components/store/line-item"
import { Niche } from "@/components/store/arch"
import { useSheet } from "@/components/store/use-sheet"

/** How far the bag is from free delivery. */
export function DeliveryProgress({ total, freeOver }: { total: number; freeOver: number }) {
  const left = freeOver - total
  return (
    <div>
      <p className="text-[.9375rem]">{left < 0 ? <strong>Your delivery is free.</strong> : <>Add {rupees(left + 1)} more for <strong>free delivery</strong>.</>}</p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-stone-deep" aria-hidden="true"><div className="h-full bg-gold transition-[width] duration-500" style={{ width: `${Math.min(100, (total / freeOver) * 100)}%` }} /></div>
    </div>
  )
}

export default function BagDrawer({ freeOver }: { freeOver: number }) {
  const { items, total, itemCount, isOpen, setOpen } = useCart()
  const pathname = usePathname()
  const close = () => setOpen(false)
  const ref = useSheet<HTMLDivElement>(isOpen, close)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setOpen(false) }, [pathname])
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Close bag" tabIndex={-1} className="fade absolute inset-0 bg-green-deep/50" onClick={close} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="bag-title" className="sheet-right absolute inset-y-0 right-0 flex w-[min(28rem,100vw)] flex-col bg-ground">
        <div className="flex items-center justify-between border-b border-line py-3 pl-5 pr-2">
          <h2 id="bag-title" className="subtitle">Your bag{itemCount > 0 && ` (${itemCount})`}</h2>
          <button type="button" className="grid size-12 place-items-center" onClick={close} aria-label="Close bag"><X size={24} strokeWidth={1.6} /></button>
        </div>
        {!items.length ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <Niche className="w-28" />
            <p className="subtitle mt-6">Your bag is empty</p>
            <p className="mt-2 text-quiet">New to BY12? A 3ml tester is the easiest way to start.</p>
            <Link href="/shop" onClick={close} className="btn btn-green mt-6 w-full">See the perfumes</Link>
            <Link href="/testers" onClick={close} className="btn btn-line mt-3 w-full">Try a tester</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5">
              <div className="pt-5"><DeliveryProgress total={total} freeOver={freeOver} /></div>
              <ul>{items.map(i => <LineItem key={lineKey(i)} item={i} onNavigate={close} />)}</ul>
            </div>
            <div className="border-t border-line bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
              <p className="flex items-baseline justify-between"><span>Subtotal</span><span className="text-xl font-bold">{rupees(total)}</span></p>
              <Link href="/checkout" onClick={close} className="btn btn-green mt-4 w-full">Check out</Link>
              <Link href="/cart" onClick={close} className="mt-1 flex min-h-11 items-center justify-center"><span className="link">View bag or add a code</span></Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
