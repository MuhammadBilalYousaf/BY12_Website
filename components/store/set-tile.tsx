"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useCart } from "@/lib/contexts"
import type { Deal, Product } from "@/lib/types"
import { bottlesIn, dealAsProduct, shortTitle } from "@/components/store/deal-product"
import { dealPath } from "@/lib/seo"
import { rupees } from "@/lib/world"

/** Pages are static, so a set that ended since the last build hides itself. */
const hasEnded = (deal: Deal) => !!deal.endDate && new Date(deal.endDate).getTime() < Date.now()

export default function SetTile({ deal, products, priority }: { deal: Deal; products: Product[]; priority?: boolean }) {
  const { addItem } = useCart()
  const [ended, setEnded] = useState(false)
  useEffect(() => setEnded(hasEnded(deal)), [deal])
  const bottles = bottlesIn(deal, products)
  const saving = deal.originalPrice - deal.dealPrice
  const title = shortTitle(deal.title)
  if (ended) return null
  return (
    <article className="group flex flex-col border border-line bg-white">
      <Link href={dealPath(deal)} tabIndex={-1} aria-hidden="true" className="relative block aspect-square overflow-hidden bg-stone sm:aspect-[5/4]">
        {deal.cover ? <Image src={deal.cover} alt="" fill priority={priority} sizes="(max-width: 1023px) 100vw, 46vw" className="object-cover object-bottom" />
          : bottles.length && bottles.every(b => b.cutout) ? (
            <div className="niche absolute! bottom-0 left-1/2 h-[94%] -translate-x-1/2" data-tone="green"><div className="niche-edge"><div className="niche-wall" /></div><div className="niche-stage">{bottles.map(b => <Image key={`${b.product.id}${b.size}`} src={b.cutout} alt="" width={384} height={800} className="transition-transform duration-500 group-hover:-translate-y-1" style={{ height: b.size >= 50 ? "88%" : "74%" }} />)}</div></div>
          ) : <Image src={deal.imageUrl} alt="" fill sizes="(max-width: 639px) 100vw, 40vw" className="object-cover" />}
      </Link>
      <div className="flex flex-1 flex-col p-6 lg:p-8">
        <h3 className="display text-3xl"><Link href={dealPath(deal)}>{title}</Link></h3>
        <ul className="mt-3">{bottles.length ? bottles.map(b => <li key={`${b.product.id}${b.size}`}>{b.product.name.split(/\s/)[0]}, {b.size}ml</li>) : deal.includedItems?.map(i => <li key={i}>{i}</li>)}</ul>
        <p className="mt-5 text-2xl font-bold">{rupees(deal.dealPrice)}</p>
        {saving > 0 && <p className="text-quiet">{rupees(deal.originalPrice)} if bought separately</p>}
        <div className="mt-auto flex flex-col gap-2 pt-6">
          <button type="button" className="btn btn-green" onClick={() => addItem(dealAsProduct(deal), 1, undefined, deal.dealPrice)}>Add the set to bag</button>
          <Link href={dealPath(deal)} className="inline-flex min-h-11 items-center justify-center"><span className="link">What is inside</span></Link>
        </div>
      </div>
    </article>
  )
}
