"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Heart } from "lucide-react"
import { useCart, useWishlist } from "@/lib/contexts"
import { motionOn } from "@/lib/motion"
import type { Product } from "@/lib/types"
import { defaultSelection, variantPrice } from "@/lib/product-pricing"
import { AUDIENCE, photosFor, rupees, splitName, worldOf } from "@/lib/world"

export interface Rating { average: number; count: number }

/** The picture leans towards the pointer, like tilting a card in your hand. */
function lean(e: React.PointerEvent<HTMLDivElement>) {
  if (e.pointerType !== "mouse" || !motionOn()) return
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 9}deg`)
  e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 7}deg`)
}

/**
 * One niche in the wall. The size buttons change the photo, the price and what gets added,
 * so a returning customer never has to open the product page.
 */
export default function ProductTile({ product, rating, priority = false, headingLevel: H = "h3" }: { product: Product; rating?: Rating; priority?: boolean; headingLevel?: "h2" | "h3" }) {
  const { addItem } = useCart()
  const { isInWishlist, addItem: save, removeItem: unsave } = useWishlist()
  const variants = product.isTester ? [] : [...(product.sizeVariants || [])].sort((a, b) => b.size - a.size)
  const [size, setSize] = useState(defaultSelection(product, variants.find(v => v.stock > 0)?.size).size)
  const variant = variants.find(v => v.size === size)
  const price = product.isTester ? product.price : variant ? variantPrice(variant) : product.onSale && product.salePrice ? product.salePrice : product.price
  const before = variant && price < variant.price ? variant.price : null
  const available = product.isTester ? (product.testerQuantity || 0) > 0 : variant ? variant.stock > 0 : product.inStock !== false
  const { name, note } = splitName(product.name)
  const world = worldOf(product)
  const [src, second] = photosFor(product, size)
  const saved = isInWishlist(product.id)
  const href = `/product/${product.id}`
  return (
    <article className="group flex flex-col" data-tone={world.tone}>
      <div className="tilt relative" onPointerMove={lean} onPointerLeave={e => { e.currentTarget.style.removeProperty("--rx"); e.currentTarget.style.removeProperty("--ry") }}>
        <Link href={href} tabIndex={-1} aria-hidden="true" className="photo-zoom relative block aspect-[4/5] bg-[var(--tone-wash)]">
          {src && <Image key={src} src={src} alt="" fill priority={priority} sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="fade object-cover" />}
          {second && <Image key={second} src={second} alt="" fill sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="second object-cover max-md:hidden" />}
        </Link>
        {!available && <p className="absolute left-3 top-3 bg-white px-3 py-1 text-sm font-semibold">Sold out{size ? ` in ${size}ml` : ""}</p>}
        {available && before && <p className="absolute left-3 top-3 bg-green px-3 py-1 text-sm font-semibold text-white">Save {rupees(before - price)}</p>}
        {!product.isTester && (
          <button type="button" onClick={() => (saved ? unsave(product.id) : save(product))} aria-pressed={saved} aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`} className="absolute right-2 top-2 grid size-11 place-items-center rounded-full bg-white/90 transition-colors hover:bg-white">
            <Heart size={20} strokeWidth={1.6} fill={saved ? "var(--green)" : "none"} />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <H className="display text-3xl"><Link href={href}>{name}</Link></H>
          <p className="whitespace-nowrap text-lg font-semibold">{before && <s className="mr-2 text-base font-normal text-quiet"><span className="sr-only">Was </span>{rupees(before)}</s>}{rupees(price)}</p>
        </div>
        <p className="mt-1.5">{product.isTester ? `${product.testerSize || 3}ml to try on your own skin` : world.line}</p>
        <p className="mt-0.5 text-[.9375rem] text-quiet">{[AUDIENCE[product.category], !product.isTester && note].filter(Boolean).join(". ")}</p>
        {rating && rating.count > 0 && <p className="mt-1.5 text-[.9375rem]"><span className="stars" aria-hidden="true">★</span> {rating.average.toFixed(1)} from {rating.count} {rating.count === 1 ? "review" : "reviews"}</p>}
        <div className="mt-auto flex gap-2 pt-5">
          {variants.length > 1 && (
            <div role="group" aria-label={`${name} size`} className="flex shrink-0 overflow-hidden rounded-[3px] border border-input">
              {variants.map(v => <button key={v.size} type="button" onClick={() => setSize(v.size)} aria-pressed={v.size === size} className={`min-h-12 px-3.5 font-medium transition-colors ${v.size === size ? "bg-stone-deep" : "hover:bg-stone"}`}>{v.size}ml</button>)}
            </div>
          )}
          <button type="button" disabled={!available} onClick={() => addItem(product, 1, size, price)} className="btn btn-green flex-1 px-3">{available ? "Add to bag" : "Sold out"}</button>
        </div>
      </div>
    </article>
  )
}
