"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import type { Product } from "@/lib/types"
import { defaultSelection } from "@/lib/product-pricing"
import ProductTile, { type Rating } from "@/components/store/product-tile"
import { Niche } from "@/components/store/arch"

const TABS = [["/shop", "All"], ["/shop/men", "For men"], ["/shop/women", "For women"], ["/shop/unisex", "For everyone"]]

export default function ShopWall({ products, ratings, category }: { products: Product[]; ratings: Record<string, Rating>; category?: string }) {
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState("featured")
  useEffect(() => { setSearch(new URLSearchParams(window.location.search).get("search") || "") }, [])
  const shown = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean)
    const price = (p: Product) => defaultSelection(p).price
    const list = products.filter(p => (!category || p.category === category) && words.every(w => `${p.name} ${p.description} ${p.keywords} ${p.category}`.toLowerCase().includes(w)))
    if (sort === "low") list.sort((a, b) => price(a) - price(b))
    else if (sort === "high") list.sort((a, b) => price(b) - price(a))
    else if (sort === "featured") list.sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
    return list
  }, [products, category, search, sort])
  const current = category ? `/shop/${category.toLowerCase()}` : "/shop"
  return (
    <div className="wrap pb-20">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line">
        <nav aria-label="Perfume collections" className="-mx-1 flex max-w-full overflow-x-auto">
          {TABS.map(([href, label]) => <Link key={href} href={href} aria-current={href === current ? "page" : undefined} className={`flex min-h-14 shrink-0 items-center whitespace-nowrap border-b-2 px-2.5 font-medium sm:px-3.5 ${href === current ? "border-gold" : "border-transparent text-quiet hover:text-ink"}`}>{label}</Link>)}
        </nav>
        {products.length > 3 && (
          <label className="flex items-center gap-3 pb-3 sm:pb-0">Sort by
            <select value={sort} onChange={e => setSort(e.target.value)} className="min-h-11 rounded-[3px] border border-input bg-white px-3"><option value="featured">Featured</option><option value="newest">Newest</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select>
          </label>
        )}
      </div>
      {search && <p className="pt-6" aria-live="polite">{shown.length} {shown.length === 1 ? "perfume matches" : "perfumes match"} “{search}”. <button type="button" className="link min-h-11" onClick={() => { setSearch(""); history.replaceState(null, "", current) }}>Show all</button></p>}
      {shown.length ? (
        <div className="grid gap-y-14 pt-8 sm:grid-cols-2 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6">{shown.map((p, i) => <div key={p.id} className="settle grid" style={{ animationDelay: `${i * 90}ms` }}><ProductTile product={p} rating={ratings[p.id]} priority={i < 2} headingLevel="h2" /></div>)}
          {category && !search && shown.length < 3 && (
            <div className={`relative flex flex-col overflow-hidden bg-[#f5e7dc] lg:min-h-96 ${shown.length === 1 ? "lg:col-span-2" : "sm:max-lg:col-span-2"}`}>
              <div className="relative order-last aspect-[3/2] lg:absolute lg:inset-0 lg:aspect-auto"><Image src="/brand/testers-1800.webp" alt="" fill sizes="(max-width: 1023px) 100vw, 66vw" className="object-cover object-right" /></div>
              <div className="relative max-w-[22rem] p-7 lg:p-10"><h2 className="title">Not sure yet?</h2><p className="mt-3 text-lg">Any scent can be yours, whatever the label says. Wear a 3ml tester first, or see every perfume.</p><div className="mt-6 flex flex-wrap gap-3"><Link href="/testers" className="btn btn-green">Try a tester</Link><Link href="/shop" className="btn btn-line">See all perfumes</Link></div></div>
            </div>
          )}
        </div>
      ) : (
        <div className="mx-auto max-w-md py-20 text-center"><Niche className="mx-auto w-28" /><p className="subtitle mt-6">This niche is empty for now</p><p className="mt-2 text-quiet">Nothing here matches yet.</p><Link href="/shop" className="btn btn-green mt-6" onClick={() => setSearch("")}>See all perfumes</Link></div>
      )}
    </div>
  )
}
