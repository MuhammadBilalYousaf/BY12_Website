"use client"

import Link from "next/link"
import { useWishlist } from "@/lib/contexts"
import type { Product } from "@/lib/types"
import ProductTile from "@/components/store/product-tile"
import { Niche } from "@/components/store/arch"

/** Saved ids, shown with today's prices and stock. */
export default function WishlistView({ products, compact }: { products: Product[]; compact?: boolean }) {
  const { wishlist, isLoading } = useWishlist()
  const saved = wishlist.flatMap(w => products.filter(p => p.id === w.id))
  const H = compact ? "h2" : "h1"
  return (
    <div className={compact ? "" : "wrap py-10 lg:py-14"}>
      <H className={compact ? "title" : "display text-[clamp(2.5rem,1.7rem+3.2vw,4.5rem)]"}>Saved perfumes</H>
      {isLoading ? <div className="min-h-72" aria-busy="true" /> : saved.length ? <div className={`mt-8 grid gap-y-14 sm:grid-cols-2 sm:gap-x-5 lg:gap-x-6 ${compact ? "" : "lg:grid-cols-3"}`}>{saved.map(p => <ProductTile key={p.id} product={p} headingLevel={compact ? "h3" : "h2"} />)}</div>
        : <div className="py-14 text-center"><Niche className="mx-auto w-28" /><p className="mt-6 text-lg">Nothing saved yet. Press the heart on a perfume to keep it here.</p><Link href="/shop" className="btn btn-green mt-5">See the perfumes</Link></div>}
    </div>
  )
}
