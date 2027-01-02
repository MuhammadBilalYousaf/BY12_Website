"use client"

import { useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { useAuth, useCart } from "@/lib/contexts"
import { recordEcommerce } from "@/lib/google-analytics"
import { useQuote } from "@/lib/store-api"
import type { Product } from "@/lib/types"
import { rupees, splitName } from "@/lib/world"
import { DeliveryProgress } from "@/components/store/bag-drawer"
import LineItem, { lineKey } from "@/components/store/line-item"
import { CouponBox, Totals } from "@/components/store/totals"
import { Problem } from "@/components/store/form-bits"
import { Niche } from "@/components/store/arch"

export function EmptyBag() {
  return (
    <div className="wrap flex flex-col items-center py-20 text-center">
      <Niche className="w-36" />
      <h1 className="title mt-8">Your bag is empty</h1>
      <p className="mt-3 max-w-[40ch]">Choose a bottle, or start with a 3ml tester if you want to smell it first.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3"><Link href="/shop" className="btn btn-green">See the perfumes</Link><Link href="/testers" className="btn btn-line">Try a tester</Link></div>
    </div>
  )
}

export default function CartView({ freeOver, testers }: { freeOver: number; testers: Product[] }) {
  const { items, total, couponCode, isLoading, addItem, setOpen } = useCart()
  const { user } = useAuth()
  const { quote, error, loading } = useQuote(items, couponCode, user?.email, false, !isLoading)
  const seen = useRef(false)
  useEffect(() => { if (!isLoading && items.length && !seen.current) seen.current = recordEcommerce("view_cart", items) }, [items, isLoading])
  if (isLoading) return <div className="wrap min-h-[60vh] py-16" aria-busy="true"><p className="sr-only">Loading your bag</p></div>
  if (!items.length) return <EmptyBag />
  const extra = testers.filter(t => !items.some(i => i.product.id === t.id || splitName(i.product.name).name === splitName(t.name).name)).slice(0, 2)
  return (
    <div className="wrap py-10 lg:py-14">
      <h1 className="display text-[clamp(2.5rem,1.7rem+3.2vw,4.5rem)]">Your bag</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <div>
          <DeliveryProgress total={total} freeOver={freeOver} />
          <ul className="mt-5 border-t border-line">{items.map(i => <LineItem key={lineKey(i)} item={i} />)}</ul>
          {extra.length > 0 && <section aria-labelledby="extra" className="mt-10"><h2 id="extra" className="subtitle">Smell something new</h2><ul className="mt-4 grid gap-3">{extra.map(t => <li key={t.id} className="flex items-center gap-4 bg-stone p-3">{t.imageUrl && <Image src={t.imageUrl} alt="" width={128} height={128} className="size-16 rounded-sm object-cover" />}<p className="flex-1"><strong>{splitName(t.name).name} tester</strong><br />{t.testerSize || 3}ml for {rupees(t.price)}</p><button type="button" className="btn btn-line px-4" onClick={() => { addItem(t); setOpen(false) }}>Add</button></li>)}</ul></section>}
        </div>
        <aside aria-label="Order summary" className="self-start border border-line bg-white p-6 lg:sticky lg:top-28">
          <CouponBox quote={quote} />
          <div className={`mt-6 transition-opacity ${loading ? "opacity-50" : ""}`} aria-live="polite">{quote ? <Totals q={quote} /> : !error && <p>Working out your total…</p>}</div>
          <Problem>{error}</Problem>
          <Link href="/checkout" className="btn btn-green mt-6 w-full">Check out</Link>
          <Link href="/shop" className="mt-1 flex min-h-11 items-center justify-center"><span className="link">Keep looking</span></Link>
        </aside>
      </div>
    </div>
  )
}
