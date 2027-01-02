"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Heart, Mail, Minus, Plus, Rotate3d, Share2 } from "lucide-react"
import { useAuth, useCart, useWishlist } from "@/lib/contexts"
import type { Product } from "@/lib/types"
import { defaultSelection, variantPrice } from "@/lib/product-pricing"
import { recordEcommerce } from "@/lib/google-analytics"
import { trackProductView } from "@/lib/tracking"
import BottleStage from "@/components/three/bottle-stage"
import { AUDIENCE, bottleName, cutoutFor, photosFor, rupees, splitName, worldOf } from "@/lib/world"
import { WhatsApp } from "@/components/store/icons"
import { whatsapp } from "@/lib/contact"
import type { Rating } from "@/components/store/product-tile"

const ModelCanvas = dynamic(() => import("@/components/product-model-canvas"), { ssr: false })

interface Props { product: Product; testers: Product[]; rating: Rating; shippingFee: number; freeOver: number; codEnabled: boolean; payLabels: string[] }

export default function ProductView({ product, testers, rating, shippingFee, freeOver, codEnabled, payLabels }: Props) {
  const router = useRouter()
  const { addItem, setOpen } = useCart()
  const { user } = useAuth()
  const { isInWishlist, addItem: save, removeItem: unsave } = useWishlist()
  const variants = useMemo(() => (product.isTester ? [] : [...(product.sizeVariants || [])].sort((a, b) => b.size - a.size)), [product])
  const first = defaultSelection(product, variants.find(v => v.stock > 0)?.size).size
  const [size, setSize] = useState(first)
  const [quantity, setQuantity] = useState(1)
  const [shot, setShot] = useState(0)
  const [model, setModel] = useState(false)
  const [modelFailed, setModelFailed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showBar, setShowBar] = useState(false)
  const buyRef = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const asked = Number(new URLSearchParams(window.location.search).get("size"))
    if (variants.some(v => v.size === asked)) setSize(asked)
  }, [variants])

  const variant = variants.find(v => v.size === size)
  const price = product.isTester ? product.price : variant ? variantPrice(variant) : product.onSale && product.salePrice ? product.salePrice : product.price
  const before = variant && price < variant.price ? variant.price : null
  const stock = product.isTester ? product.testerQuantity || 0 : variant ? variant.stock : product.stock ?? (product.inStock ? 20 : 0)
  const available = stock > 0
  const max = product.isTester ? 1 : Math.min(20, stock)
  const { name, note } = splitName(product.name)
  const world = worldOf(product)
  const photos = photosFor(product, size)
  const modelUrl = variant?.modelUrl || (product.modelSize === size ? product.modelUrl : "") || ""
  // The three 50ml bottles have a built-in 3D model; any other size uses the file added in the admin panel.
  const built = !product.isTester && size === 50 ? bottleName(name) : null
  const card = product.isTester ? null : bottleName(name)
  const canTurn = !!built || (!!modelUrl && !modelFailed)
  const saved = isInWishlist(product.id)
  const link = `https://www.bilalyousaf12.store/product/${product.id}${variant ? `?size=${size}` : ""}`

  useEffect(() => { trackProductView(product.id, product.name, user?.email, user?.id).catch(() => {}) }, [product.id, product.name, user?.email, user?.id])
  useEffect(() => { recordEcommerce("view_item", [{ product, quantity: 1, selectedSize: size, selectedPrice: price }]) }, [product, size, price])
  useEffect(() => { setShot(0); setModel(false); setModelFailed(false); setQuantity(q => Math.max(1, Math.min(q, max || 1))); strip.current?.scrollTo({ left: 0 }) }, [size, max])
  useEffect(() => {
    if (!buyRef.current) return
    const seen = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0))
    seen.observe(buyRef.current)
    return () => seen.disconnect()
  }, [])

  function choose(next: number) {
    setSize(next)
    history.replaceState(null, "", `/product/${product.id}?size=${next}`)
  }
  const add = () => addItem(product, quantity, size, price)
  const buyNow = () => { add(); setOpen(false); router.push("/checkout") }
  async function share() {
    try {
      if (navigator.share) return await navigator.share({ title: product.name, url: link })
      await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2500)
    } catch {}
  }
  function show(i: number) {
    setModel(false); setShot(i)
    const el = strip.current
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: "smooth" })
  }

  return (
    <div data-tone={world.tone}>
      <div className="wrap grid gap-8 pb-16 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-14 lg:pb-24">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="relative -mx-5 bg-[var(--tone-wash)] lg:mx-0">
            {model && built ? (
              <div className="fade relative aspect-[4/5] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/brand/world-${built}-phone-860.webp`} alt="" className="absolute inset-0 size-full object-cover object-bottom" />
                <BottleStage bottles={[built]} active={built} photo={cutoutFor(product, 50)} label={`${name} 50ml bottle`} foot={0.256} tall={0.56} ingredients className="absolute! inset-0" />
                <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center font-medium text-white">Drag to turn the bottle</p>
              </div>
            ) : model && modelUrl ? (
              <div className="aspect-[4/5] w-full"><ModelCanvas modelUrl={modelUrl} productName={product.name} preview onError={() => { setModel(false); setModelFailed(true) }} /></div>
            ) : (
              <div ref={strip} onScroll={e => { const el = e.currentTarget; setShot(Math.round(el.scrollLeft / el.clientWidth)) }} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]" tabIndex={photos.length > 1 ? 0 : undefined} aria-label={`${name} photos`} role="group">
                {photos.map((src, i) => <div key={src} className="relative aspect-[4/5] w-full shrink-0 snap-center"><Image src={src} alt={i === 0 ? product.altText || `${name} by BY12${size ? `, ${size}ml bottle` : ""}` : `${name}${size ? ` ${size}ml` : ""}, photo ${i + 1}`} fill priority={i === 0} sizes="(max-width: 1023px) 100vw, 52vw" className="object-cover" /></div>)}
                {!photos.length && <div className="grid aspect-[4/5] w-full place-items-center">Photo coming soon</div>}
              </div>
            )}
          </div>
          {(photos.length > 1 || canTurn) && (
            <div className="mt-3 flex flex-wrap gap-3">
              {photos.length > 1 && photos.map((src, i) => <button key={src} type="button" onClick={() => show(i)} aria-label={`Show photo ${i + 1}`} aria-current={!model && shot === i} className={`relative h-20 w-16 overflow-hidden rounded-sm outline-offset-2 ${!model && shot === i ? "outline-2 outline-gold" : ""}`}><Image src={src} alt="" fill sizes="128px" className="object-cover" /></button>)}
              {canTurn && <button type="button" onClick={() => setModel(m => !m)} aria-pressed={model} className={`flex h-20 w-28 flex-col items-center justify-center gap-1 rounded-sm border text-sm font-medium ${model ? "border-gold bg-stone" : "border-input bg-white hover:bg-stone"}`}><Rotate3d size={22} strokeWidth={1.5} />Turn it in 3D</button>}
            </div>
          )}
        </div>

        <div>
          <h1 className="display text-[clamp(3rem,2rem+4vw,5rem)]">{name}</h1>
          {note && <p className="mt-1 text-lg text-quiet">{note}</p>}
          {product.isTester ? <p className="mt-4 text-xl">{product.testerSize || 3}ml, enough to wear it for a few days and decide.</p> : world.line && <p className="mt-4 text-xl">{world.line}.</p>}
          {rating.count > 0 && <a href="#reviews" className="mt-3 inline-flex min-h-11 items-center gap-2"><span className="stars" aria-hidden="true">★</span><span className="link">{rating.average.toFixed(1)} from {rating.count} {rating.count === 1 ? "review" : "reviews"}</span></a>}

          <p className="mt-5 flex flex-wrap items-baseline gap-x-3"><span className="text-3xl font-bold">{rupees(price)}</span>{before && <><s className="text-lg text-quiet"><span className="sr-only">Was </span>{rupees(before)}</s><span className="font-semibold text-gold-ink">You save {rupees(before - price)}</span></>}</p>

          {variants.length > 0 && (
            <fieldset className="mt-7">
              <legend className="label">Size</legend>
              <div className="grid grid-cols-2 gap-3">
                {variants.map(v => {
                  const p = variantPrice(v)
                  return (
                    <label key={v.size} className={`cursor-pointer rounded-[3px] border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-green ${v.size === size ? "border-green bg-[var(--tone-wash)] shadow-[inset_0_0_0_1px_var(--green)]" : "border-input bg-white hover:border-ink"}`}>
                      <input type="radio" name="size" value={v.size} checked={v.size === size} onChange={() => choose(v.size)} className="sr-only" />
                      <span className="flex items-baseline justify-between gap-2"><strong className="text-xl">{v.size}ml</strong><span className="font-semibold">{rupees(p)}</span></span>
                      <span className="mt-1 block text-[.9375rem] text-quiet">{v.stock < 1 ? "Sold out" : `${rupees(p / v.size)} per ml`}</span>
                    </label>
                  )
                })}
              </div>
              <p className="mt-2 text-[.9375rem] text-quiet">Not sure which size? <Link href="/guides/30ml-vs-50ml-perfume" className="link">Compare 30ml and 50ml</Link></p>
            </fieldset>
          )}

          <div ref={buyRef} className="mt-6">
            {available ? (
              <>
                <div className="flex gap-3">
                  {!product.isTester && (
                    <div className="flex shrink-0 items-center rounded-[3px] border border-input bg-white">
                      <button type="button" className="grid h-12 w-11 place-items-center disabled:opacity-35" disabled={quantity <= 1} onClick={() => setQuantity(q => q - 1)} aria-label="One less"><Minus size={16} /></button>
                      <span className="min-w-6 text-center font-semibold" aria-live="polite" aria-label={`Quantity ${quantity}`}>{quantity}</span>
                      <button type="button" className="grid h-12 w-11 place-items-center disabled:opacity-35" disabled={quantity >= max} onClick={() => setQuantity(q => q + 1)} aria-label="One more"><Plus size={16} /></button>
                    </div>
                  )}
                  <button type="button" onClick={add} className="btn btn-green flex-1">Add to bag</button>
                </div>
                <button type="button" onClick={buyNow} className="btn btn-line mt-3 w-full">Buy it now</button>
                {!product.isTester && stock <= 5 && <p className="mt-3 font-medium text-gold-ink">Only {stock} left in this size</p>}
              </>
            ) : (
              <><p className="btn w-full cursor-default bg-stone-deep">Sold out{size ? ` in ${size}ml` : ""}</p><a href={whatsapp(`Hi BY12, please tell me when ${name}${size ? ` ${size}ml` : ""} is back.`)} target="_blank" rel="noopener" className="btn btn-line mt-3 w-full"><WhatsApp /> Ask when it is back</a></>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-x-6">
            {!product.isTester && <button type="button" className="inline-flex min-h-11 items-center gap-2" aria-pressed={saved} onClick={() => (saved ? unsave(product.id) : save(product))}><Heart size={18} strokeWidth={1.6} fill={saved ? "var(--green)" : "none"} />{saved ? "Saved" : "Save for later"}</button>}
            <button type="button" className="inline-flex min-h-11 items-center gap-2" onClick={share}><Share2 size={18} strokeWidth={1.6} /><span aria-live="polite">{copied ? "Link copied" : "Share"}</span></button>
            {card && <Link href={`/card?perfume=${card}`} className="inline-flex min-h-11 items-center gap-2"><Mail size={18} strokeWidth={1.6} />Send as a card</Link>}
            <a href={whatsapp(`Hi BY12, I have a question about ${name}: ${link}`)} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2"><WhatsApp size={18} />Ask on WhatsApp</a>
          </div>

          {testers.map(t => (
            <div key={t.id} className="mt-7 flex flex-wrap items-center gap-4 bg-[var(--tone-wash)] p-4">
              {t.imageUrl && <Image src={t.imageUrl} alt="" width={128} height={128} className="size-20 shrink-0 rounded-sm object-cover" />}
              <p className="min-w-36 flex-1"><strong>Never smelled {name}?</strong><br /><Link href={`/product/${t.id}`} className="link">Try {t.testerSize || 3}ml first</Link> for {rupees(t.price)}.</p>
              <button type="button" className="btn btn-line w-full shrink-0 px-4 sm:w-auto" onClick={() => addItem(t)}>Add tester</button>
            </div>
          ))}

          <dl className="mt-8 border-t border-line">
            {[
              ["Delivery", `3 to 5 working days across Pakistan. ${rupees(shippingFee)}, or free over ${rupees(freeOver)}.`],
              ["Payment", [codEnabled && "Cash when it arrives", payLabels.length && `${codEnabled ? "or in advance" : "In advance"} by ${payLabels.join(" or ")}`].filter(Boolean).join(", ") + "."],
              ["Returns", "7 days, if the bottle is unopened."],
              ...(AUDIENCE[product.category] ? [["Made for", AUDIENCE[product.category].replace("For ", "").replace(/^./, c => c.toUpperCase())]] : []),
            ].map(([term, text]) => <div key={term} className="grid grid-cols-[6.5rem_1fr] gap-4 border-b border-line py-3.5"><dt className="font-semibold">{term}</dt><dd>{text}{term === "Returns" && <> <Link href="/refund" className="link">Read the policy</Link></>}</dd></div>)}
          </dl>
        </div>
      </div>

      {showBar && available && (
        <div className="settle fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)]">
          <div className="wrap flex items-center justify-between gap-4 py-2.5">
            <p className="min-w-0"><span className="subtitle block truncate">{name}{size ? `, ${size}ml` : ""}</span><span className="font-semibold">{rupees(price * quantity)}</span></p>
            <button type="button" onClick={add} className="btn btn-green shrink-0">Add to bag</button>
          </div>
        </div>
      )}
    </div>
  )
}
