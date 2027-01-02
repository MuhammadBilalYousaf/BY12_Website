"use client"

import Image from "next/image"
import Link from "next/link"
import { useCart } from "@/lib/contexts"
import type { Product } from "@/lib/types"
import { AUDIENCE, rupees, splitName, worldOf } from "@/lib/world"

export default function TesterList({ testers, products }: { testers: Product[]; products: Product[] }) {
  const { addItem, items } = useCart()
  if (!testers.length) return <p className="text-lg">All testers are out at the moment. <Link href="/shop" className="link">See the full bottles</Link>.</p>
  return (
    <ul className="grid gap-6 lg:grid-cols-2">
      {testers.map(t => {
        const { name } = splitName(t.name)
        const full = products.find(p => splitName(p.name).name === name)
        const available = (t.testerQuantity || 0) > 0
        const inBag = items.some(i => i.product.id === t.id)
        return (
          <li key={t.id} className="grid grid-cols-[38%_1fr] bg-[var(--tone-wash)]" data-tone={worldOf(full || t).tone}>
            <Link href={`/product/${t.id}`} tabIndex={-1} aria-hidden="true" className="relative min-h-64">{t.imageUrl && <Image src={t.imageUrl} alt="" fill sizes="(max-width: 1023px) 40vw, 20vw" className="object-cover" />}</Link>
            <div className="flex flex-col p-5 sm:p-7">
              <h2 className="display text-3xl sm:text-4xl"><Link href={`/product/${t.id}`}>{name}</Link></h2>
              <p className="mt-2">{full ? worldOf(full).line : AUDIENCE[t.category]}</p>
              <p className="mt-3 text-lg"><strong>{rupees(t.price)}</strong> for {t.testerSize || 3}ml</p>
              <div className="mt-auto pt-5">
                <button type="button" disabled={!available || inBag} onClick={() => addItem(t)} className="btn btn-green w-full">{!available ? "Sold out" : inBag ? "In your bag" : "Add tester"}</button>
                {full && <Link href={`/product/${full.id}`} className="mt-1 flex min-h-11 items-center justify-center text-center"><span className="link">See the bottle</span></Link>}
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
