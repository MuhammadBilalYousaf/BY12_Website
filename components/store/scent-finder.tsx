"use client"

import { useState } from "react"
import Link from "next/link"
import type { Product } from "@/lib/types"
import { useCart } from "@/lib/contexts"
import { bottleName, rupees, splitName, worldOf } from "@/lib/world"
import { defaultSelection } from "@/lib/product-pricing"

/** One plain question. The niche changes with the answer. */
export default function ScentFinder({ products, testers }: { products: Product[]; testers: Product[] }) {
  const choices = products.map(p => ({ product: p, world: worldOf(p), ...splitName(p.name) })).filter(c => c.world.moment && bottleName(c.name))
  const [picked, setPicked] = useState(0)
  const { addItem } = useCart()
  if (choices.length < 2) return null
  const c = choices[picked]
  const tester = testers.find(t => splitName(t.name).name === c.name && (t.testerQuantity || 0) > 0)
  const price = defaultSelection(c.product).price
  return (
    <section aria-labelledby="finder" className="bg-stone">
      <div className="wrap grid items-center gap-10 py-16 lg:grid-cols-[1fr_27rem_1fr] lg:gap-14 lg:py-24">
        <div>
          <h2 id="finder" className="title">When will you wear it?</h2>
          <div role="radiogroup" aria-labelledby="finder" className="mt-7 border-t border-stone-deep">
            {choices.map((x, i) => (
              <label key={x.product.id} className={`flex min-h-16 cursor-pointer items-center gap-4 border-b border-stone-deep text-lg transition-colors hover:bg-white/50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-green ${i === picked ? "font-semibold" : ""}`}>
                <input type="radio" name="moment" checked={i === picked} onChange={() => setPicked(i)} className="sr-only" />
                <span aria-hidden="true" className={`size-3.5 shrink-0 rotate-45 border transition-colors ${i === picked ? "border-gold bg-gold" : "border-quiet"}`} />
                {x.world.moment}
              </label>
            ))}
          </div>
        </div>
        <div className="finder-door mx-auto w-[min(21rem,80vw)] lg:w-full">
          <div className="door-inside">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {choices.map((x, i) => { const scene = bottleName(x.name); return scene && <img key={x.product.id} src={`/brand/life-${scene}-1000.webp`} alt={i === picked ? `${x.name}: ${x.world.moment.toLowerCase()}` : ""} width={1000} height={1250} loading="lazy" decoding="async" data-on={i === picked || undefined} /> })}
          </div>
        </div>
        <div aria-live="polite">
          <h3 key={c.name} className="settle display text-5xl">{c.name}</h3>
          <p className="mt-3 text-lg">{c.world.line}.</p>
          {c.note && <p className="mt-1 text-quiet">{c.note}</p>}
          <div className="mt-7 flex flex-col gap-3">
            {tester && <button type="button" className="btn btn-green" onClick={() => addItem(tester)}>Try the 3ml for {rupees(tester.price)}</button>}
            <Link href={`/product/${c.product.id}`} className={`btn ${tester ? "btn-line" : "btn-green"}`}>See {c.name}, from {rupees(Math.min(price, ...(c.product.sizeVariants || []).filter(v => v.stock > 0).map(v => defaultSelection(c.product, v.size).price)))}</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
