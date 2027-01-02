"use client"

import Image from "next/image"
import Link from "next/link"
import { Minus, Plus } from "lucide-react"
import { useCart } from "@/lib/contexts"
import type { CartItem } from "@/lib/types"
import { dealPath } from "@/lib/seo"
import { mainPhoto, rupees, splitName } from "@/lib/world"

export const lineKey = (i: CartItem) => `${i.product.id}:${i.selectedSize ?? ""}`

export function LinePhoto({ item, className = "w-20" }: { item: CartItem; className?: string }) {
  const src = mainPhoto(item.product, item.selectedSize)
  return <span className={`block aspect-[4/5] shrink-0 overflow-hidden rounded-sm bg-stone ${className}`}>{src && <Image src={src} alt="" width={256} height={320} className="h-full w-full object-cover" />}</span>
}

export default function LineItem({ item, onNavigate }: { item: CartItem; onNavigate?: () => void }) {
  const { updateQuantity, removeItem } = useCart()
  const { product, selectedSize, quantity } = item
  const { name } = splitName(product.name)
  const price = item.selectedPrice ?? product.price
  const href = product.isDeal ? dealPath({ id: product.dealId || product.id, title: product.name }) : `/product/${product.id}${selectedSize && !product.isTester ? `?size=${selectedSize}` : ""}`
  const stock = product.sizeVariants?.find(v => v.size === selectedSize)?.stock
  const max = product.isTester ? 1 : Math.min(20, stock || 20)
  return (
    <li className="flex gap-4 border-b border-line py-5">
      <Link href={href} onClick={onNavigate} tabIndex={-1} aria-hidden="true"><LinePhoto item={item} /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-3">
          <div className="min-w-0">
            <Link href={href} onClick={onNavigate} className="subtitle block">{name}</Link>
            <p className="text-quiet">{product.isDeal ? product.includedItems?.join(" and ") || "Gift set" : product.isTester ? `${selectedSize || 3}ml tester` : `${selectedSize}ml`}</p>
          </div>
          <p className="whitespace-nowrap font-semibold">{rupees(price * quantity)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          {product.isTester ? <span className="text-sm text-quiet">One per order</span> : (
            <div className="flex items-center rounded-[3px] border border-input">
              <button type="button" className="grid size-11 place-items-center disabled:opacity-35" disabled={quantity <= 1} onClick={() => updateQuantity(product.id, quantity - 1, selectedSize)} aria-label={`One less ${name}`}><Minus size={16} /></button>
              <span className="min-w-8 text-center font-semibold" aria-live="polite" aria-label={`Quantity ${quantity}`}>{quantity}</span>
              <button type="button" className="grid size-11 place-items-center disabled:opacity-35" disabled={quantity >= max} onClick={() => updateQuantity(product.id, quantity + 1, selectedSize)} aria-label={`One more ${name}`}><Plus size={16} /></button>
            </div>
          )}
          <button type="button" className="link min-h-11 text-[.9375rem] text-quiet hover:text-ink" onClick={() => removeItem(product.id, selectedSize)} aria-label={`Remove ${name}`}>Remove</button>
        </div>
      </div>
    </li>
  )
}
