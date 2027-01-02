"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { Menu, Search, ShoppingBag, UserRound, X } from "lucide-react"
import { useAuth, useCart } from "@/lib/contexts"
import { rupees } from "@/lib/world"
import { useSheet } from "@/components/store/use-sheet"
import { PHONE, whatsapp } from "@/lib/contact"

const LINKS = [
  { href: "/shop", label: "Perfumes" },
  { href: "/testers", label: "Testers" },
  { href: "/deals", label: "Gift sets" },
  { href: "/guides", label: "Guides" },
  { href: "/about", label: "Our story" },
]
type Hit = { href: string; name: string; note: string; price: number; image: string; words: string }

export default function Header({ notice }: { notice: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user } = useAuth()
  const { itemCount, setOpen } = useCart()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const menuRef = useSheet<HTMLDivElement>(menu, () => setMenu(false))
  const searchRef = useSheet<HTMLDivElement>(search, () => setSearch(false))
  useEffect(() => { setMenu(false); setSearch(false) }, [pathname])

  const here = (href: string) => pathname === href || pathname.startsWith(`${href}/`) || (href === "/shop" && pathname.startsWith("/product/"))
  return (
    <>
      <p className="bg-green px-4 py-2 text-center text-sm text-white">{notice}</p>
      <header className="sticky top-0 z-40 border-b border-line bg-ground">
        <div className="wrap grid h-[4.5rem] grid-cols-[1fr_auto_1fr] items-center lg:h-20">
          <div className="flex items-center">
            <button type="button" className="-ml-3 grid size-12 place-items-center lg:hidden" onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu}><Menu size={24} strokeWidth={1.6} /></button>
            <nav aria-label="Main" className="hidden gap-7 lg:flex">
              {LINKS.slice(0, 3).map(l => <NavLink key={l.href} {...l} active={here(l.href)} />)}
            </nav>
          </div>
          <Link href="/" aria-label="BY12 home" className="block">
            <Image src="/brand/by12-gold-lockup.webp" alt="BY12" width={689} height={312} priority unoptimized className="h-11 w-auto lg:h-[3.25rem]" />
          </Link>
          <div className="flex items-center justify-end">
            <nav aria-label="More" className="mr-5 hidden gap-7 lg:flex">
              {LINKS.slice(3).map(l => <NavLink key={l.href} {...l} active={here(l.href)} />)}
            </nav>
            <button type="button" className="grid size-12 place-items-center" onClick={() => setSearch(true)} aria-label="Search perfumes"><Search size={22} strokeWidth={1.6} /></button>
            <Link href={user ? "/profile" : "/sign-in"} className="hidden size-12 place-items-center sm:grid" aria-label={user ? "Your account" : "Sign in"}><UserRound size={22} strokeWidth={1.6} /></Link>
            <button type="button" className="relative -mr-3 grid size-12 place-items-center" onClick={() => setOpen(true)} aria-label={`Open bag, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}>
              <ShoppingBag size={22} strokeWidth={1.6} />
              {itemCount > 0 && <span className="absolute right-1 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-green px-1 text-xs font-bold text-white">{itemCount}</span>}
            </button>
          </div>
        </div>
      </header>

      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" tabIndex={-1} className="fade absolute inset-0 bg-green-deep/50" onClick={() => setMenu(false)} />
          <div ref={menuRef} role="dialog" aria-modal="true" aria-label="Menu" className="sheet-left absolute inset-y-0 left-0 flex w-[min(22rem,88vw)] flex-col overflow-y-auto bg-ground">
            <div className="flex h-[4.5rem] items-center justify-between border-b border-line pl-5 pr-2">
              <Image src="/brand/by12-gold-lockup.webp" alt="" width={689} height={312} unoptimized className="h-10 w-auto" />
              <button type="button" className="grid size-12 place-items-center" onClick={() => setMenu(false)} aria-label="Close menu"><X size={24} strokeWidth={1.6} /></button>
            </div>
            <nav aria-label="Menu" className="flex flex-col px-5 py-4">
              {LINKS.map(l => <Link key={l.href} href={l.href} className="display border-b border-line py-4 text-3xl">{l.label}</Link>)}
              {[{ href: "/track-order", label: "Track an order" }, { href: user ? "/profile" : "/sign-in", label: user ? "Your account" : "Sign in" }, { href: "/wishlist", label: "Saved perfumes" }, { href: "/blog", label: "Journal" }, { href: "/contact", label: "Contact" }].map(l => <Link key={l.href} href={l.href} className="flex min-h-12 items-center text-lg">{l.label}</Link>)}
            </nav>
            <a href={whatsapp("Hi BY12, I need help choosing a perfume.")} target="_blank" rel="noopener" className="mt-auto border-t border-line bg-stone px-5 py-5"><span className="font-semibold">Ask us on WhatsApp</span><br />{PHONE}</a>
          </div>
        </div>
      )}
      {search && <SearchSheet panelRef={searchRef} close={() => setSearch(false)} go={href => { setSearch(false); router.push(href) }} />}
    </>
  )
}

function NavLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return <Link href={href} aria-current={active ? "page" : undefined} className={`flex h-12 items-center border-b-2 font-medium transition-colors ${active ? "border-gold" : "border-transparent hover:border-line"}`}>{label}</Link>
}

let index: Hit[] | null = null

function SearchSheet({ panelRef, close, go }: { panelRef: React.RefObject<HTMLDivElement | null>; close: () => void; go: (href: string) => void }) {
  const [hits, setHits] = useState<Hit[]>(index || [])
  const [failed, setFailed] = useState(false)
  const [q, setQ] = useState("")
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    input.current?.focus()
    if (index) return
    fetch("/search-index").then(r => (r.ok ? r.json() : Promise.reject())).then(data => { index = data; setHits(data) }).catch(() => setFailed(true))
  }, [])
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const found = hits.filter(h => words.every(w => h.words.includes(w))).slice(0, 8)
  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Close search" tabIndex={-1} className="fade absolute inset-0 bg-green-deep/50" onClick={close} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Search" className="fade absolute inset-x-0 top-0 max-h-dvh overflow-y-auto bg-ground">
        <div className="wrap py-5 lg:py-8">
          <form className="flex items-center gap-2 border-b-2 border-green" onSubmit={e => { e.preventDefault(); if (found[0]) go(found[0].href); else if (q.trim()) go(`/shop?search=${encodeURIComponent(q.trim())}`) }}>
            <Search size={24} strokeWidth={1.6} className="shrink-0" aria-hidden="true" />
            <input ref={input} type="search" value={q} onChange={e => setQ(e.target.value)} aria-label="Search perfumes, testers and gift sets" placeholder="Coffee, rose, tester…" className="display h-16 w-full min-w-0 bg-transparent text-2xl outline-none placeholder:text-quiet/70 lg:text-4xl" />
            <button type="button" onClick={close} className="grid size-12 shrink-0 place-items-center" aria-label="Close search"><X size={24} strokeWidth={1.6} /></button>
          </form>
          <div aria-live="polite" className="pt-6">
            {failed && <p>Search could not load. <Link href="/shop" className="link">See all perfumes</Link></p>}
            {!failed && hits.length > 0 && !found.length && <p>Nothing matches “{q}”. <Link href="/shop" className="link">See all perfumes</Link></p>}
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {found.map(h => (
                <li key={h.href} className="border-b border-line">
                  <Link href={h.href} onClick={close} className="flex min-h-20 items-center gap-4 py-3">
                    {h.image ? <Image src={h.image} alt="" width={128} height={160} className="h-16 w-[3.25rem] rounded-sm bg-stone object-cover" /> : <span className="h-16 w-[3.25rem] bg-stone" />}
                    <span className="min-w-0 flex-1"><span className="subtitle block">{h.name}</span><span className="block truncate text-quiet">{h.note}</span></span>
                    <span className="whitespace-nowrap font-semibold">{rupees(h.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
